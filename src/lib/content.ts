// Content loader (v2).
//
// Source-of-truth contract per WEBSITE-BUILD-SPEC-v2-ADDENDUM.md §1:
//   - taxonomy.json drives navigation. Every planned_lessons[] entry has
//     {id, slug, title, format} and is rendered — either as a real article
//     (file exists + status published, or in the launch allowlist) or as a
//     coming-soon placeholder.
//   - 11 India clusters, 3 abroad packs and the guide for visitors to India
//     share the article routing shape /{category}/{slug}/ (ADR 013).
//   - The site has two levels, topics and lessons (ADR 011). The taxonomy still
//     groups each topic's lessons into subtopics; that grouping is editorial
//     only: it orders a topic's lessons (so related ones stay together) and is
//     never linked or put in a URL. Only /visitors/ shows it, as the guide's
//     areas. The pre-2026-09-28 addresses
//     /{category}/{subtopic}/{slug}/ and /{category}/{subtopic}/ redirect
//     (public/.htaccess).
//   - All counts come from taxonomy. We never recompute "published vs planned"
//     for navigation — only for the "is this single article live?" check.

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import yaml from 'js-yaml';
import {
  CONTENT_REPO_PATH,
  DEFAULT_LOCALE,
  LAUNCH_LESSON_IDS,
  PUBLISH_MODE,
  type Locale,
} from '../config.ts';

// From the website root, where builds and tests run: once Astro bundles this
// module, its own file sits elsewhere (a folder deeper since Astro 7).
const CONTENT_ROOT = path.resolve(process.cwd(), CONTENT_REPO_PATH);
const TAXONOMY_PATH = path.join(CONTENT_ROOT, '01-taxonomy', 'taxonomy.json');
const CLUSTERS_ROOT = path.join(CONTENT_ROOT, '02-clusters');
const ABROAD_ROOT = path.join(CONTENT_ROOT, '03-abroad');
const VISITORS_ROOT = path.join(CONTENT_ROOT, '04-foreigners-to-india');

/** The guide for visitors to India: its taxonomy id, and its address. */
export const VISITORS_ID = 'visitors';

// ---------- Raw taxonomy shapes (v2) ----------

export interface RawPlannedLesson {
  id: string;
  slug: string;
  title: string;
  format: LessonFormat;
}

export interface RawSubtopic {
  id: string;
  title: Record<string, string>;
  planned_lessons: RawPlannedLesson[];
}

export interface RawCluster {
  id: string;
  title: Record<string, string>;
  icon: string;
  lesson_id_prefix: string;
  description: Record<string, string>;
  subtopics: RawSubtopic[];
  lesson_count?: number;
}

export interface RawTaxonomy {
  version: string;
  platform: { name: string; default_locale: string };
  clusters: RawCluster[];
  abroad_packs: RawCluster[];
  visitors_module: RawCluster;
}

// ---------- Lesson shapes (parsed from .md frontmatter) ----------

export type LessonFormat = 'scenario' | 'comparison' | 'rule';

export interface QuizOption {
  id: string;
  text: string;
  feedback?: string;
  correct?: boolean;
}

export interface QuizQuestion {
  question: string;
  type?: 'single_choice' | 'multi_choice';
  options: QuizOption[];
  explanation?: string;
  sources?: Array<{ id: string }>;
}

export interface LessonSource {
  id?: string;
  type?: string;
  title?: string;
  publisher?: string;
  year?: number | string;
  jurisdiction?: string;
  url?: string;
  accessed?: string;
}

export interface Lesson {
  id: string;
  slug: string;
  title: string;
  cluster: string;
  subtopic: string;
  format: LessonFormat;
  length_min: number;
  last_updated: string;
  /**
   * Article version. Convention from 2026-06-07 onward: quoted string with "v" prefix,
   * e.g. `"v1.0"` on first publish, `"v1.1"` on minor edit, `"v2.0"` on major edit.
   * Pre-2026-06-07 articles (the original 28) initially carried the legacy unquoted form `"1.0"` (retrofitted to `"v1.0"` on 2026-06-11);
   * the renderer normalises both to display as `v1.0`.
   * Bump rules: `learncivicsense-workflow/05-editorial-checklists.md`.
   */
  version: string;
  locale: Locale;
  status: string;
  tldr: string[];
  /**
   * SEO page description (target 150-160 chars), written from outside the article
   * in a search-snippet register — distinct from `tldr`, which is conversational.
   * Required for articles authored from 2026-06-20 onward; empty string for the
   * pre-backfill articles (see BACKFILL-LOG-2026-06-20.md in lcs-workflow). The
   * renderer falls back to `tldr[0]` while a file is un-backfilled.
   */
  meta_description: string;
  /** Optional Open Graph / social-card title override; falls back to `title`. */
  og_title?: string;
  /** Optional Open Graph / social-card description override; falls back to `meta_description`. */
  og_description?: string;
  /**
   * What the lesson's illustration shows, written with it (lcs-content#10), used
   * as the picture's alt text and its share-card description. Optional: the
   * earliest illustrated lessons have none, and use the title instead.
   */
  image_alt?: string;
  sources: LessonSource[];
  related: string[];
  tags: string[];
  body: string;
  quiz: QuizQuestion[] | null;
  filename: string;
}

// ---------- Loading the taxonomy ----------

let cachedTaxonomy: RawTaxonomy | null = null;

export function loadTaxonomy(): RawTaxonomy {
  if (cachedTaxonomy) return cachedTaxonomy;
  const raw = readFileSync(TAXONOMY_PATH, 'utf8');
  cachedTaxonomy = JSON.parse(raw) as RawTaxonomy;
  return cachedTaxonomy;
}

// ---------- Navigable Category (cluster, abroad pack OR visitors guide) ----------
//
// They all share the same /{category}/{slug}/ routing. We unify them as
// `NavCategory`, so counts, search, the sitemaps and every list of topics cover
// them all. Only the guide's own page differs (src/pages/visitors/index.astro).

export type NavCategoryGroup = 'india' | 'abroad' | 'visitors';

export interface NavCategory {
  id: string;
  title: string;
  description: string;
  icon: string;
  lessonIdPrefix: string;
  /** Directory under content repo where .md files for this category live. */
  contentDir: string;
  /** Which homepage section / sidebar group this belongs to. */
  group: NavCategoryGroup;
  /**
   * Every planned lesson in the topic, published or not, in taxonomy order
   * (the taxonomy's subtopics one after another, each in its own order).
   */
  articles: PlannedArticle[];
  /** Total planned lessons (taxonomy-derived). */
  lessonCount: number;
}

export interface PlannedArticle {
  id: string;
  slug: string;
  title: string;
  format: LessonFormat;
  /** True if a backing .md file exists AND it counts as published. */
  published: boolean;
  /** Parent link — handy for ArticleListItem / search index meta. */
  category: NavCategory;
}

// ---------- File-existence detection ----------
//
// Filenames in the content repo don't always match the taxonomy slug 1:1.
// E.g. taxonomy says `queue-001.slug = the-gate-rush-and-why-the-plane-...`
// but the file on disk is `queue-001-the-gate-rush.en.md`. So we can't build
// the path from the slug alone — we scan the lessons/ dir per category and
// map by lesson id (`{prefix}-{NNN}`), which is the stable key.

/** Cache: `category.id::locale` → ( `lesson_id` → full file path ). */
const lessonFileIndex = new Map<string, Map<string, string>>();

function getLessonFileIndex(cat: NavCategory, locale: Locale): Map<string, string> {
  const cacheKey = `${cat.id}::${locale}`;
  const cached = lessonFileIndex.get(cacheKey);
  if (cached) return cached;

  const index = new Map<string, string>();
  const dir = path.join(cat.contentDir, 'lessons');
  if (existsSync(dir)) {
    // Match `{prefix}-{digits}-anything.{locale}.md` — the id is `{prefix}-{NNN}`.
    const idRegex = new RegExp(
      `^(${escapeRegex(cat.lessonIdPrefix)}-\\d+)-.*\\.${escapeRegex(locale)}\\.md$`,
    );
    for (const file of readdirSync(dir)) {
      const m = file.match(idRegex);
      if (m?.[1]) index.set(m[1], path.join(dir, file));
    }
  }
  lessonFileIndex.set(cacheKey, index);
  return index;
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Pull a locale value from a {en: "...", hi: "...", ...} map with sensible fallback.
 * Returns the requested locale, then English, then the empty string. Keeps strict
 * `noUncheckedIndexedAccess` happy without sprinkling `as string` casts.
 */
function pickI18n(map: Record<string, string>, locale: Locale): string {
  return map[locale] ?? map.en ?? '';
}

/**
 * "Is this planned article actually live?" per addendum §2.1:
 *   - allowlist mode + id in LAUNCH_LESSON_IDS → yes (handles the 6 draft launch lessons)
 *   - a backing .md file (matched by id, not by exact slug) exists AND its
 *     frontmatter has status: published → yes
 *   - else no
 */
function isArticlePublished(cat: NavCategory, planned: RawPlannedLesson, locale: Locale): boolean {
  if (PUBLISH_MODE === 'allowlist' && LAUNCH_LESSON_IDS.has(planned.id)) return true;
  const fp = getLessonFileIndex(cat, locale).get(planned.id);
  if (!fp) return false;
  try {
    const raw = readFileSync(fp, 'utf8');
    const fm = matter(raw).data as Record<string, unknown>;
    return fm.status === 'published';
  } catch {
    return false;
  }
}

// ---------- Building the nav tree ----------

let cachedNav: NavCategory[] | null = null;

function buildNavCategory(
  raw: RawCluster,
  group: NavCategoryGroup,
  contentRoot: string,
  locale: Locale,
): NavCategory {
  const contentDir = path.join(contentRoot, raw.id);
  // Build the category shell first so the articles can reference it.
  const cat: NavCategory = {
    id: raw.id,
    title: pickI18n(raw.title, locale),
    description: pickI18n(raw.description, locale),
    icon: raw.icon,
    lessonIdPrefix: raw.lesson_id_prefix,
    contentDir,
    group,
    articles: [],
    lessonCount: 0,
  };

  // The taxonomy's subtopics only order the lessons (ADR 011).
  for (const s of raw.subtopics) {
    for (const p of s.planned_lessons) {
      cat.articles.push({
        id: p.id,
        slug: p.slug,
        title: p.title,
        format: p.format,
        published: isArticlePublished(cat, p, locale),
        category: cat,
      });
    }
  }
  cat.lessonCount = raw.lesson_count ?? cat.articles.length;
  return cat;
}

/**
 * All navigable categories in taxonomy order: 11 India clusters, 3 abroad packs,
 * then the guide for visitors to India.
 */
export function getNavCategories(locale: Locale = DEFAULT_LOCALE): NavCategory[] {
  if (cachedNav) return cachedNav;
  const tax = loadTaxonomy();
  const out: NavCategory[] = [];
  for (const c of tax.clusters) out.push(buildNavCategory(c, 'india', CLUSTERS_ROOT, locale));
  for (const p of tax.abroad_packs) out.push(buildNavCategory(p, 'abroad', ABROAD_ROOT, locale));
  out.push(buildNavCategory(tax.visitors_module, 'visitors', VISITORS_ROOT, locale));
  cachedNav = out;
  return out;
}

export function getCategory(id: string, locale: Locale = DEFAULT_LOCALE): NavCategory | undefined {
  return getNavCategories(locale).find((c) => c.id === id);
}

export function findPlannedArticle(
  categoryId: string,
  slug: string,
  locale: Locale = DEFAULT_LOCALE,
): PlannedArticle | undefined {
  return getCategory(categoryId, locale)?.articles.find((a) => a.slug === slug);
}

/** Find a planned article anywhere in the nav tree by its stable `id` (e.g. `spaces-001`). */
export function findArticleById(
  id: string,
  locale: Locale = DEFAULT_LOCALE,
): PlannedArticle | undefined {
  for (const cat of getNavCategories(locale)) {
    const found = cat.articles.find((a) => a.id === id);
    if (found) return found;
  }
  return undefined;
}

// ---------- The visitors guide's areas ----------

export interface VisitorsArea {
  id: string;
  title: string;
  articles: PlannedArticle[];
}

/**
 * The guide's lessons grouped by area, for its own page: 64 lessons in one list
 * would be hard to scan. Areas with something to read come first, each set in
 * taxonomy order, so the readable lessons are not below dozens still to come.
 */
export function visitorsAreas(locale: Locale = DEFAULT_LOCALE): VisitorsArea[] {
  const byId = new Map(getCategory(VISITORS_ID, locale)?.articles.map((a) => [a.id, a]));
  const areas = loadTaxonomy().visitors_module.subtopics.map((s) => ({
    id: s.id,
    title: pickI18n(s.title, locale),
    articles: s.planned_lessons.flatMap((p) => byId.get(p.id) ?? []),
  }));
  const readable = (a: VisitorsArea) => a.articles.some((x) => x.published);
  return [...areas.filter(readable), ...areas.filter((a) => !readable(a))];
}

// ---------- Lesson file loading (for real articles only) ----------

const lessonCache = new Map<string, Lesson | null>();

/**
 * Parse the .md file that backs a given planned article. Returns null when there's
 * no file or the file is unreadable. The caller is responsible for first checking
 * `planned.published` before deciding how to render.
 */
export function loadLessonForArticle(
  planned: PlannedArticle,
  locale: Locale = DEFAULT_LOCALE,
): Lesson | null {
  const cacheKey = `${planned.category.id}/${planned.id}/${locale}`;
  if (lessonCache.has(cacheKey)) return lessonCache.get(cacheKey) ?? null;

  const fp = getLessonFileIndex(planned.category, locale).get(planned.id);
  let parsed: Lesson | null = null;
  if (fp) {
    parsed = parseLessonFile(fp, path.basename(fp), locale);
    if (parsed && parsed.tldr.length === 0) {
      console.warn(`[content] Published lesson ${parsed.id} has no tldr (spec §17.1)`);
    }
  }
  lessonCache.set(cacheKey, parsed);
  return parsed;
}

/**
 * Coerce a raw `tldr` frontmatter value into a clean `string[]`.
 *
 * Guards against a common YAML authoring bug: an unquoted bullet that contains
 * a `colon-space` (e.g. `- Scan before any big move: laps in progress?`) parses
 * as a single-key MAP `{ "Scan before any big move": "laps in progress?" }`
 * instead of a string. Left unhandled, that object reaches marked.parseInline
 * and throws, which would crash the ENTIRE static build over one typo.
 *
 * We reconstruct `"key: value"` from such maps so the line still renders with
 * its intended text, stringify any other non-string, and log a warning so the
 * underlying content can be fixed at source (quote the offending line).
 */
/**
 * Normalises the frontmatter `version` field to the display form `v<major>.<minor>`.
 *
 * Two on-disk formats coexist in the content repo:
 *   - New (2026-06-07 onward): quoted string with "v" prefix, e.g. `version: "v1.0"`.
 *     YAML parses this as the string `"v1.0"`.
 *   - Legacy (originally the 28 pre-2026-06-07 articles, retrofitted on 2026-06-11): formerly unquoted number, e.g. `version: 1.0`. Helper retained for defensive parsing in case any draft drifts back to the unquoted form.
 *     YAML parses this as the number `1` (drops the trailing `.0`). The unquoted form
 *     also loses the distinction between `1.0` and `1.10` (both become `1.1`), which is
 *     one of the reasons we moved to quoted strings.
 *
 * This function accepts both and always returns the canonical `v<x>.<y>` display string.
 * Falls back to `v1.0` if absent or unparseable, so the header always renders something
 * sensible even on a malformed file.
 */
function normaliseVersion(raw: unknown): string {
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return 'v1.0';
    // Already "v1.0" or "V1.0" form
    if (/^v\d+(\.\d+)?$/i.test(trimmed)) {
      return 'v' + trimmed.slice(1);
    }
    // Bare "1.0" string form
    if (/^\d+(\.\d+)?$/.test(trimmed)) {
      return 'v' + (trimmed.includes('.') ? trimmed : trimmed + '.0');
    }
    return trimmed;
  }
  if (typeof raw === 'number') {
    // Legacy unquoted YAML number like 1.0 → 1
    return Number.isInteger(raw) ? `v${raw}.0` : `v${raw}`;
  }
  return 'v1.0';
}

function normalizeTldr(raw: unknown, filename: string): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    if (typeof item === 'string') return item;
    if (item && typeof item === 'object') {
      const entries = Object.entries(item as Record<string, unknown>);
      const recovered = entries.map(([k, v]) => `${k}: ${v}`).join(' ');
      console.warn(
        `[content] ${filename}: a tldr bullet parsed as an object (likely an unquoted ` +
          `colon in YAML). Recovered as "${recovered}". Quote that line in the source.`,
      );
      return recovered;
    }
    return String(item);
  });
}

/**
 * Trim a frontmatter string field, returning '' for any non-string. Used for
 * required-but-defaultable fields like `meta_description` (which is '' on
 * pre-backfill files).
 */
export function trimmedString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Trim an OPTIONAL frontmatter string field. Returns undefined for non-strings
 * and for empty/whitespace-only values so the renderer can apply its own fallback
 * (e.g. og_title → title, og_description → meta_description).
 */
export function optionalTrimmedString(value: unknown): string | undefined {
  const s = trimmedString(value);
  return s ? s : undefined;
}

/**
 * Normalise a frontmatter date to an ISO `YYYY-MM-DD` string.
 *
 * Unquoted YAML dates (`last_updated: 2026-06-04`) are parsed by js-yaml into a
 * JS `Date` at UTC midnight. `String(date)` would then emit a long locale string
 * (`"Thu Jun 04 2026 05:30:00 GMT+0530 ..."`), which is invalid for the schema.org
 * `datePublished` / `dateModified` fields (Google requires ISO 8601).
 *
 * For a Date we read the UTC parts — js-yaml stored the authored calendar date as
 * UTC midnight, so the UTC parts recover it regardless of the build server's
 * timezone (CI runs in UTC). This matches formatDate()'s own UTC handling and
 * avoids a day-shift on non-IST runners. An already-string value is kept as-is
 * (trimmed), so a quoted `"2026-06-04"` passes straight through.
 */
export function normaliseDate(value: unknown): string {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return '';
    const year = value.getUTCFullYear();
    const month = String(value.getUTCMonth() + 1).padStart(2, '0');
    const day = String(value.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  return trimmedString(value);
}

export function parseLessonFile(filePath: string, filename: string, locale: Locale): Lesson | null {
  let raw: string;
  try {
    raw = readFileSync(filePath, 'utf8');
  } catch {
    return null;
  }

  const parsed = matter(raw);
  const fm = parsed.data as Record<string, unknown>;

  const { markdownBody, quiz } = splitBodyAndQuiz(parsed.content);

  if (!fm.id || !fm.slug || !fm.title) {
    console.warn(`[content] Skipping ${filename}: missing id/slug/title`);
    return null;
  }

  return {
    id: String(fm.id),
    slug: String(fm.slug),
    title: String(fm.title),
    cluster: String(fm.cluster ?? ''),
    subtopic: String(fm.subtopic ?? ''),
    format: (fm.format as LessonFormat) ?? 'scenario',
    length_min: typeof fm.length_min === 'number' ? fm.length_min : 3,
    last_updated: normaliseDate(fm.last_updated),
    version: normaliseVersion(fm.version),
    locale,
    status: String(fm.status ?? 'draft'),
    tldr: normalizeTldr(fm.tldr, filename),
    // SEO fields (added 2026-06-20). `meta_description` is '' on pre-backfill files
    // and the renderer falls back to tldr[0]; og_title/og_description stay undefined
    // unless authored so the renderer can apply its own fallbacks.
    meta_description: trimmedString(fm.meta_description),
    og_title: optionalTrimmedString(fm.og_title),
    og_description: optionalTrimmedString(fm.og_description),
    image_alt: optionalTrimmedString(fm.image_alt),
    sources: Array.isArray(fm.sources) ? (fm.sources as LessonSource[]) : [],
    related: Array.isArray(fm.related) ? (fm.related as string[]) : [],
    tags: Array.isArray(fm.tags) ? (fm.tags as string[]) : [],
    body: markdownBody,
    quiz,
    filename,
  };
}

function splitBodyAndQuiz(content: string): {
  markdownBody: string;
  quiz: QuizQuestion[] | null;
} {
  const fenceRegex = /\n---\s*\n([\s\S]*?quiz:[\s\S]*)$/;
  const m = content.match(fenceRegex);
  if (!m) {
    return { markdownBody: content.trimEnd(), quiz: null };
  }
  const markdownBody = content.slice(0, m.index).trimEnd();
  const quizYaml = m[1] ?? '';
  try {
    const obj = yaml.load(quizYaml) as { quiz?: QuizQuestion[] };
    return { markdownBody, quiz: obj?.quiz ?? null };
  } catch (err) {
    console.warn('[content] Failed to parse quiz block:', err);
    return { markdownBody, quiz: null };
  }
}

// ---------- Related-link resolution ----------

export interface RelatedLink {
  id: string;
  title: string;
  url: string;
  /** The topic's title, so a link can say where it leads. */
  category: string;
  /** Reading time in minutes when the target is published; undefined otherwise. */
  minutes?: number;
}

/**
 * Resolve a lesson's `related: [id, ...]` to linkable views by looking up each id
 * in the taxonomy (any category). Drops unknown IDs silently.
 */
export function resolveRelated(related: string[], locale: Locale = DEFAULT_LOCALE): RelatedLink[] {
  if (!related?.length) return [];
  const nav = getNavCategories(locale);
  const byId = new Map<string, PlannedArticle>();
  for (const cat of nav) for (const a of cat.articles) byId.set(a.id, a);

  const out: RelatedLink[] = [];
  for (const id of related) {
    const a = byId.get(id);
    if (!a) continue;
    out.push(relatedLinkOf(a));
  }
  return out;
}

/**
 * One planned article as a link that says where it leads and how long it takes.
 * The title is the taxonomy's, the one the lesson's own page shows as its h1.
 */
export function relatedLinkOf(a: PlannedArticle): RelatedLink {
  const target = a.published ? loadLessonForArticle(a) : null;
  return {
    id: a.id,
    title: a.title,
    url: articleUrl(a),
    category: a.category.title,
    minutes: target?.length_min,
  };
}

/**
 * The lesson the "Up next" card leads to: the first one the author listed. The
 * visitors guide is being written two lessons a day and its lessons mostly point
 * at ones still to come, so there it is the first that can be read, or else the
 * guide's nearest readable lesson.
 */
export function upNext(a: PlannedArticle, related: RelatedLink[]): RelatedLink | undefined {
  if (a.category.group !== 'visitors') return related[0];
  const nearest = nearestPublished(a);
  return related.find((r) => r.minutes) ?? (nearest && relatedLinkOf(nearest));
}

/**
 * The published lesson nearest to `a` in its topic's order, looking one step
 * after it, then one before, then two after, and so on. A lesson's neighbours
 * in the taxonomy are the ones most like it (they were grouped together), so
 * this is where a reader of a coming-soon page goes instead. Undefined when the
 * topic has nothing else to read.
 */
export function nearestPublished(a: PlannedArticle): PlannedArticle | undefined {
  const list = a.category.articles;
  const at = list.findIndex((x) => x.id === a.id);
  const readable = (x: PlannedArticle | undefined) => !!x && x.id !== a.id && x.published;
  for (let d = 1; d < list.length; d++) {
    if (readable(list[at + d])) return list[at + d];
    if (readable(list[at - d])) return list[at - d];
  }
  return undefined;
}

// ---------- URL helpers ----------

export function articleUrl(a: { category: NavCategory; slug: string }): string {
  return `/${a.category.id}/${a.slug}/`;
}

export function categoryUrl(categoryId: string): string {
  return `/${categoryId}/`;
}
