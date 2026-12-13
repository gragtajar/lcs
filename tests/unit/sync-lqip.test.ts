import { describe, it, expect } from 'vitest';
import { deflateSync } from 'node:zlib';
import { pngHasTransparency } from '../../scripts/sync-lqip.mjs';

/** A minimal PNG: chunk CRCs are left zero (the reader does not check them). */
function png(colourType: number, rows: number[][], extra: Array<[string, number[]]> = []) {
  const chunk = (type: string, data: Buffer) => {
    const head = Buffer.alloc(8);
    head.writeUInt32BE(data.length, 0);
    head.write(type, 4, 'latin1');
    return Buffer.concat([head, data, Buffer.alloc(4)]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(rows[0]!.length / ({ 6: 4, 4: 2, 2: 3, 0: 1, 3: 1 }[colourType] ?? 1), 0);
  ihdr.writeUInt32BE(rows.length, 4);
  ihdr[8] = 8;
  ihdr[9] = colourType;
  const raw = Buffer.concat(rows.map((r) => Buffer.from([0, ...r])));
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', ihdr),
    ...extra.map(([type, data]) => chunk(type, Buffer.from(data))),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

describe('pngHasTransparency', () => {
  it('finds no transparency in a palette PNG without a tRNS chunk (the lesson pictures)', () => {
    expect(pngHasTransparency(png(3, [[0, 1]], [['PLTE', [0, 0, 0, 255, 255, 255]]]))).toBe(false);
  });

  it('finds it in a palette PNG whose tRNS makes an entry see-through', () => {
    const plte: [string, number[]] = ['PLTE', [0, 0, 0, 255, 255, 255]];
    expect(pngHasTransparency(png(3, [[0, 1]], [plte, ['tRNS', [255, 0]]]))).toBe(true);
    expect(pngHasTransparency(png(3, [[0, 1]], [plte, ['tRNS', [255, 255]]]))).toBe(false);
  });

  it('reads every pixel of an RGBA PNG', () => {
    expect(pngHasTransparency(png(6, [[9, 9, 9, 255, 8, 8, 8, 255]]))).toBe(false);
    expect(
      pngHasTransparency(
        png(6, [
          [9, 9, 9, 255],
          [8, 8, 8, 254],
        ]),
      ),
    ).toBe(true);
  });

  it('treats anything it cannot read as transparent, so no wrong preview is made', () => {
    expect(pngHasTransparency(Buffer.from('not a png'))).toBe(true);
  });
});
