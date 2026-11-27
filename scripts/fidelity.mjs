// Keeps each essay in step with its source doc. A doc's text is saved locally in
// drafts/<problem>.source.md (drafts/ is never committed).
//
//   node fidelity.mjs check news-feed
//     Is every sentence and table cell of the doc on the built page (site/dist)?
//     Differences listed in drafts/news-feed.check.json under "expected" are deliberate,
//     and the phrases under "mustNotAppear" must never be on the page.
//
//   node fidelity.mjs diff drafts/news-feed.prev.md drafts/news-feed.source.md
//     What changed between two versions of a doc (sentences and numbers), and where
//     each old sentence is used in site/src: essay text, diagram captions, panels, widgets.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;

const norm = (s) =>
  s
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/…/g, '...')
    .replace(/\*\*|`/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** Table cells, and the sentences of every other line. */
function unitsOf(markdown) {
  const units = [];
  for (const raw of markdown.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('|')) {
      units.push(...line.split('|').map((c) => c.trim()).filter((c) => c && !/^:?-+:?$/.test(c)));
      continue;
    }
    const body = line.replace(/^#+\s*/, '').replace(/^(\d+\.|-)\s+/, '');
    units.push(...body.split(/(?<=[.?!])\s+(?=["“A-Z0-9])/).map((s) => s.trim()));
  }
  return [...new Set(units.map(norm).filter(Boolean))];
}

/** The text a reader sees: no scripts, styles or tooltip definitions. */
function pageText(html) {
  const text = html
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<template[\s\S]*?<\/template>/g, ' ')
    .replace(/<span class="term-tip"[^>]*>[\s\S]*?<\/span>/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
  return norm(text);
}

function check(problem) {
  const source = join(ROOT, 'drafts', `${problem}.source.md`);
  const page = join(ROOT, 'site', 'dist', 'problems', problem, 'index.html');
  const config = join(ROOT, 'drafts', `${problem}.check.json`);
  for (const f of [source, page]) if (!existsSync(f)) throw new Error(`Missing ${relative(ROOT, f)}. Save the doc, then build the site.`);
  const { expected = [], mustNotAppear = [] } = existsSync(config) ? JSON.parse(readFileSync(config, 'utf8')) : {};

  const text = pageText(readFileSync(page, 'utf8'));
  const units = unitsOf(readFileSync(source, 'utf8'));
  const allowed = new Set(expected.map(norm));
  const missing = units.filter((u) => !text.includes(u));
  const unexpected = missing.filter((u) => !allowed.has(u));
  const leaked = mustNotAppear.filter((p) => text.toLowerCase().includes(p.toLowerCase()));

  console.log(`${units.length} sentences and cells; ${units.length - missing.length} on the page word for word, ${missing.length - unexpected.length} deliberately different.`);
  if (unexpected.length) {
    console.log(`\nNot on the page (update the essay, or list them as expected):`);
    for (const u of unexpected) console.log(`  - ${u}`);
  }
  if (leaked.length) console.log(`\nMust not appear, but does: ${leaked.join(', ')}`);
  if (!unexpected.length && !leaked.length) console.log('In step with the doc.');
  process.exitCode = unexpected.length || leaked.length ? 1 : 0;
}

function* sourceFiles(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* sourceFiles(path);
    else if (/\.(mdx|ts|tsx|astro|ya?ml)$/.test(name) && !name.endsWith('.test.ts')) yield path;
  }
}

const words = (s) => norm(s).toLowerCase().replace(/[^a-z0-9,.×÷≈ ]/g, ' ').split(/\s+/).filter(Boolean);
const grams = (s, n = 5) => {
  const w = words(s);
  return new Set(w.length < n ? [w.join(' ')] : w.slice(0, w.length - n + 1).map((_, i) => w.slice(i, i + n).join(' ')));
};
const numbers = (s) => (s.match(/\d[\d,]*(\.\d+)?/g) ?? []).filter((n) => n.replace(/,/g, '').length > 1 || /\d,\d/.test(n));

function diff(oldPath, newPath) {
  const before = unitsOf(readFileSync(oldPath, 'utf8'));
  const after = unitsOf(readFileSync(newPath, 'utf8'));
  const afterSet = new Set(after);
  const beforeSet = new Set(before);
  const removed = before.filter((u) => !afterSet.has(u));
  const added = after.filter((u) => !beforeSet.has(u));

  const lines = [];
  for (const file of sourceFiles(join(ROOT, 'site', 'src'))) {
    readFileSync(file, 'utf8')
      .split('\n')
      .forEach((line, i) => {
        const plain = line.replace(/<[^>]+>/g, '');
        if (plain.trim()) lines.push({ where: `${relative(ROOT, file)}:${i + 1}`, grams: grams(plain) });
      });
  }

  console.log(`${removed.length} sentences removed or changed, ${added.length} added.`);
  for (const u of removed) {
    const g = grams(u);
    const uses = lines.filter((l) => [...g].some((x) => l.grams.has(x))).map((l) => l.where);
    console.log(`\n- ${u}\n  used at: ${uses.length ? uses.join(', ') : 'nowhere (fine if it was cut on purpose)'}`);
  }
  for (const u of added) console.log(`\n+ ${u}`);

  const count = (units) => units.flatMap(numbers).reduce((m, n) => m.set(n, (m.get(n) ?? 0) + 1), new Map());
  const [nb, na] = [count(before), count(after)];
  const changed = [...new Set([...nb.keys(), ...na.keys()])].filter((n) => (nb.get(n) ?? 0) !== (na.get(n) ?? 0));
  if (changed.length) {
    console.log(`\nNumbers whose use changed (check src/lib, widgets and tests too): ${changed.map((n) => `${n} (${nb.get(n) ?? 0} → ${na.get(n) ?? 0})`).join(', ')}`);
  }
}

const [mode, ...args] = process.argv.slice(2);
if (mode === 'check' && args[0]) check(args[0]);
else if (mode === 'diff' && args.length === 2) diff(args[0], args[1]);
else {
  console.log('Usage:\n  node fidelity.mjs check <problem>\n  node fidelity.mjs diff <old.md> <new.md>');
  process.exitCode = 2;
}
