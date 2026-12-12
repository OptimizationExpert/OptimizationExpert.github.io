// Guards the Persian <-> English note pairing (the language switch).
// Pairing is automatic in src/i18n/pairs.ts: a note is paired when
// src/content/notes/**/<slug>.md and src/content/notes-en/**/<slug>.md both exist.
// This check fails the build early if something would break that.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, basename, dirname } from 'node:path';

const root = process.env.NOTES_ROOT || join(process.cwd(), 'src', 'content');

function walk(dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (/\.(md|mdx)$/i.test(e.name)) out.push(p);
  }
  return out;
}

function load(base) {
  const bySlug = new Map();
  const warnings = [];
  for (const file of walk(base)) {
    const name = basename(file).replace(/\.(md|mdx)$/i, '');
    const slug = (name === 'index' ? basename(dirname(file)) : name).toLowerCase();
    const raw = readFileSync(file, 'utf8');
    const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
    const draft = /^draft:\s*true\s*$/m.test(fm);
    if (name !== 'index' && basename(dirname(file)).toLowerCase() !== slug) {
      warnings.push(`folder name differs from file name: ${file}`);
    }
    if (!bySlug.has(slug)) bySlug.set(slug, []);
    bySlug.get(slug).push({ file, draft });
  }
  return { bySlug, warnings };
}

const fa = load(join(root, 'notes'));
const en = load(join(root, 'notes-en'));
const errors = [];

for (const [label, set] of [['notes', fa], ['notes-en', en]]) {
  for (const [slug, files] of set.bySlug) {
    if (files.length > 1) {
      errors.push(`Duplicate slug "${slug}" in ${label}:\n    ${files.map((f) => f.file).join('\n    ')}`);
    }
  }
}

for (const [slug, files] of en.bySlug) {
  if (files.every((f) => f.draft)) continue;
  const faFiles = fa.bySlug.get(slug);
  if (!faFiles || faFiles.every((f) => f.draft)) {
    const hint = [...fa.bySlug.keys()].find((k) => k.startsWith(slug) || slug.startsWith(k) || k.replace(/-en$/, '') === slug.replace(/-en$/, ''));
    errors.push(`English note "${slug}" has no published Persian note with the same file name.` + (hint ? ` Did you mean "${hint}"?` : '') + `\n    ${files[0].file}`);
  }
}

for (const w of [...fa.warnings, ...en.warnings]) console.warn(`[note-pairs] warning: ${w}`);
if (errors.length) {
  console.error('\n[note-pairs] ERROR - the language switch would break:\n');
  for (const e of errors) console.error('  - ' + e);
  console.error('\nFix: English and Persian notes must use the SAME file name (no "-en" suffix, no renamed slug).\n');
  process.exit(1);
}
const paired = [...en.bySlug.keys()].filter((s) => fa.bySlug.has(s)).length;
console.log(`[note-pairs] OK - ${paired} English notes, all paired with a Persian note.`);
