// Sync src/data/article-lqip.json: a blurred preview of each lesson picture.
//
// Runs before `astro build`, after sync:images (see package.json). For every
// image in src/data/article-images.json it keeps a tiny, already-blurred WebP
// (24px wide, about 100 bytes) as a data: URI. The pages show it in the
// picture's frame until the picture itself arrives, instead of a plain tint.
//
// Only images missing from the committed file are fetched, so a normal build
// needs no network. `--refresh` fetches every one again (after re-uploading a
// picture under the same name). The previews are public delivery URLs; no key.
//
// A picture with transparent pixels gets no preview: the preview sits under
// the picture and would show through.
//
// Safety: this NEVER fails the build. An image it cannot fetch simply has no
// preview, and its frame shows the plain tint as before.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const REGISTRY_PATH = path.join(ROOT, 'src', 'data', 'article-images.json');
const LQIP_PATH = path.join(ROOT, 'src', 'data', 'article-lqip.json');
const ENDPOINT = (
  process.env.PUBLIC_IMAGEKIT_URL_ENDPOINT || 'https://ik.imagekit.io/civic'
).replace(/\/+$/, '');
/** 24px wide, blurred by ImageKit, WebP: about 100 bytes, smooth when scaled up. */
export const PREVIEW_TRANSFORM = 'w-24,f-webp,q-30,bl-2';
/** A small PNG of the same picture, read only to check for transparency. */
const ALPHA_CHECK_TRANSFORM = 'w-64,f-png';

/**
 * Whether a PNG has any pixel that is not fully opaque. Handles the colour
 * types ImageKit returns: palette (3, transparency only in a tRNS chunk),
 * truecolour or grey without alpha (2, 0: opaque unless tRNS), and with alpha
 * (6, 4: every pixel's alpha is read). 8-bit depth only; anything else is
 * treated as transparent, so it gets no preview rather than a wrong one.
 *
 * @param {Buffer} png
 * @returns {boolean}
 */
export function pngHasTransparency(png) {
  const SIGNATURE = '89504e470d0a1a0a';
  if (png.subarray(0, 8).toString('hex') !== SIGNATURE) return true;
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colourType = -1;
  let hasTrns = false;
  const idat = [];
  while (offset + 8 <= png.length) {
    const length = png.readUInt32BE(offset);
    const type = png.subarray(offset + 4, offset + 8).toString('latin1');
    const data = png.subarray(offset + 8, offset + 8 + length);
    offset += 12 + length;
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colourType = data[9];
    } else if (type === 'tRNS') {
      // Palette: any entry below 255 is see-through. Grey or truecolour: one
      // colour is declared transparent.
      hasTrns = colourType === 3 ? data.some((alpha) => alpha < 255) : true;
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
  }
  if (colourType === 3 || colourType === 2 || colourType === 0) return hasTrns;
  if ((colourType !== 6 && colourType !== 4) || bitDepth !== 8) return true;
  const channels = colourType === 6 ? 4 : 2;
  const stride = width * channels;
  const raw = inflateSync(Buffer.concat(idat));
  let previous = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = Uint8Array.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let x = 0; x < stride; x++) {
      const left = x >= channels ? line[x - channels] : 0;
      const up = previous[x];
      const upLeft = x >= channels ? previous[x - channels] : 0;
      if (filter === 1) line[x] = (line[x] + left) & 255;
      else if (filter === 2) line[x] = (line[x] + up) & 255;
      else if (filter === 3) line[x] = (line[x] + ((left + up) >> 1)) & 255;
      else if (filter === 4) {
        const p = left + up - upLeft;
        const pa = Math.abs(p - left);
        const pb = Math.abs(p - up);
        const pc = Math.abs(p - upLeft);
        line[x] = (line[x] + (pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft)) & 255;
      }
    }
    for (let x = channels - 1; x < stride; x += channels) {
      if (line[x] < 255) return true;
    }
    previous = line;
  }
  return false;
}

async function fetchBytes(url) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
      if (res.ok) return Buffer.from(await res.arrayBuffer());
      if (res.status < 500 && res.status !== 429) return null;
    } catch {
      // Network hiccup: try again.
    }
    await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
  }
  return null;
}

/** The preview for one image path as a data: URI, or null (transparent, or unreachable). */
async function previewFor(imagePath) {
  const clean = imagePath.replace(/^\/+/, '');
  const png = await fetchBytes(`${ENDPOINT}/tr:${ALPHA_CHECK_TRANSFORM}/${clean}`);
  if (!png || pngHasTransparency(png)) return null;
  const webp = await fetchBytes(`${ENDPOINT}/tr:${PREVIEW_TRANSFORM}/${clean}`);
  if (!webp || webp.subarray(8, 12).toString('latin1') !== 'WEBP') return null;
  return `data:image/webp;base64,${webp.toString('base64')}`;
}

async function main() {
  const refresh = process.argv.includes('--refresh');
  const registry = JSON.parse(readFileSync(REGISTRY_PATH, 'utf8')).images;
  const existing =
    !refresh && existsSync(LQIP_PATH) ? JSON.parse(readFileSync(LQIP_PATH, 'utf8')).images : {};
  const images = {};
  const todo = [];
  for (const [id, imagePath] of Object.entries(registry)) {
    if (typeof existing[id] === 'string') images[id] = existing[id];
    else todo.push([id, imagePath]);
  }
  let skipped = 0;
  // Four at a time: a few hundred tiny requests to the CDN at most.
  for (let i = 0; i < todo.length; i += 4) {
    const batch = todo.slice(i, i + 4);
    const results = await Promise.all(batch.map(([, imagePath]) => previewFor(imagePath)));
    batch.forEach(([id], k) => {
      if (results[k]) images[id] = results[k];
      else skipped++;
    });
  }
  const sorted = Object.fromEntries(Object.entries(images).sort(([a], [b]) => a.localeCompare(b)));
  const out = {
    _note:
      'A blurred 24px preview of each lesson picture, shown in its frame until it loads. Generated by scripts/sync-lqip.mjs; edits are overwritten.',
    transform: PREVIEW_TRANSFORM,
    images: sorted,
  };
  const next = `${JSON.stringify(out, null, 2)}\n`;
  const previous = existsSync(LQIP_PATH) ? readFileSync(LQIP_PATH, 'utf8') : '';
  if (next !== previous) writeFileSync(LQIP_PATH, next);
  console.log(
    `[sync:lqip] ${Object.keys(sorted).length} previews (${todo.length - skipped} fetched` +
      `${skipped ? `, ${skipped} without one: transparent or unreachable` : ''}).`,
  );
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  main().catch((err) => {
    // Never fail the build: pages fall back to the plain tint.
    console.warn(`[sync:lqip] skipped: ${err?.message ?? err}`);
  });
}
