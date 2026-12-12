/**
 * Persian <-> English page pairs.
 *
 * The English site is a consulting-focused companion to the Persian learning site,
 * not a full translation, so only these pages have counterparts. They drive:
 *  - the language switch button (falls back to the other site's home page), and
 *  - reciprocal hreflang links, which Google requires to pair the two versions.
 */
export const LANG_PAIRS: Array<{ fa: string; en: string }> = [
  { fa: '/', en: '/en/' },
  { fa: '/consultation/', en: '/en/services/' },
  { fa: '/projects/', en: '/en/projects/' },
  { fa: '/instructors/dr-soroudi/', en: '/en/about/' },
  { fa: '/contact/', en: '/en/contact/' },
];

/**
 * Notes that have an English companion under /en/notes/<slug>/.
 *
 * This is computed from the content folders, so it can never drift: a note is
 * paired automatically when a published (non-draft) Persian note in
 * src/content/notes and an English note in src/content/notes-en have the same
 * slug. The slug is the markdown file name without extension (or the folder
 * name for index.md), the same rule `entrySlug` uses for routing.
 * To add a translation, just add the English note with the same file name.
 */
const faRaw = import.meta.glob('../content/notes/**/*.{md,mdx}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;
const enRaw = import.meta.glob('../content/notes-en/**/*.{md,mdx}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function slugOf(file: string): string {
  const parts = file.split('/');
  const name = (parts.pop() ?? '').replace(/\.(?:md|mdx)$/i, '');
  // Astro lowercases entry ids when building routes, so compare lowercase too
  // (a file named CP-debug.md is served at /notes/cp-debug/).
  return (name === 'index' ? (parts.pop() ?? '') : name).toLowerCase();
}

function publishedSlugs(files: Record<string, string>): Set<string> {
  const slugs = new Set<string>();
  for (const [file, raw] of Object.entries(files)) {
    const frontmatter = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
    if (/^draft:\s*true\s*$/m.test(frontmatter)) continue;
    slugs.add(slugOf(file));
  }
  return slugs;
}

const faSlugs = publishedSlugs(faRaw);
const TRANSLATED_NOTE_SLUGS: string[] = [...publishedSlugs(enRaw)].filter((s) => faSlugs.has(s));

const TRANSLATED_SET = new Set(TRANSLATED_NOTE_SLUGS);

const withSlash = (p: string) => (p.endsWith('/') ? p : `${p}/`);

/** Counterpart of a /notes/<slug>/ <-> /en/notes/<slug>/ pair, if the note is translated. */
function noteCounterpart(p: string): { lang: 'fa' | 'en'; path: string } | undefined {
  const faMatch = p.match(/^\/notes\/([^/]+)\/$/);
  if (faMatch && TRANSLATED_SET.has(faMatch[1])) {
    return { lang: 'en', path: `/en/notes/${faMatch[1]}/` };
  }
  const enMatch = p.match(/^\/en\/notes\/([^/]+)\/$/);
  if (enMatch && TRANSLATED_SET.has(enMatch[1])) {
    return { lang: 'fa', path: `/notes/${enMatch[1]}/` };
  }
  return undefined;
}

/** Counterpart of a path in the other language, or undefined if it has none. */
export function counterpart(pathname: string): { lang: 'fa' | 'en'; path: string } | undefined {
  const p = withSlash(decodeURI(pathname));
  for (const pair of LANG_PAIRS) {
    if (pair.fa === p) return { lang: 'en', path: pair.en };
    if (pair.en === p) return { lang: 'fa', path: pair.fa };
  }
  return noteCounterpart(p);
}

/** Where the language button should go from this page. */
export function switchTarget(pathname: string): string {
  const pair = counterpart(pathname);
  if (pair) return pair.path;
  return decodeURI(pathname).startsWith('/en/') ? '/' : '/en/';
}
