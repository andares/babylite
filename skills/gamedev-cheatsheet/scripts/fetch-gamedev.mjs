#!/usr/bin/env node
/**
 * Fetches the upstream game-dev concept pages into a local markdown snapshot.
 *
 *   node scripts/fetch-gamedev.mjs            # → ../references/raw-doc/ (inside this skill)
 *   node scripts/fetch-gamedev.mjs --dir /tmp/snap
 *   node scripts/fetch-gamedev.mjs --check    # report missing/changed/extra pages, write nothing
 *
 * Snapshot files are named `<slug>.md` (no number prefix): upstream reorders its
 * concepts, so the order number is display-only and lives in frontmatter. A normal
 * fetch also removes local snapshot files whose slug is no longer on the home page.
 *
 * This script ships with the skill — it is the one file under `scripts/` that is
 * published — so an installed copy can refresh its own snapshot:
 *
 *   node ~/.agents/skills/gamedev-cheatsheet/scripts/fetch-gamedev.mjs
 *
 * Why this is a script and not shipped content: gamedev-cheatsheet.com is
 * © Nicolas Zullo with no reuse license, so this repository must not redistribute
 * its text. The skill ships our own distilled notes plus a link per concept; this
 * script exists so *you* can keep a personal, greppable copy of the upstream
 * pages next to those notes. The output directory is git-ignored and is not part
 * of the published npm package (see package.json "files" and .gitignore).
 *
 * No dependencies: Node 18+ `fetch`, and a small regex-based HTML reader tuned to
 * the site's static markup. If the site changes shape, the extraction fails loudly
 * instead of writing half-empty pages.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// This file lives in <skill>/scripts/, so the skill base directory is one level up.
const SKILL = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://gamedev-cheatsheet.com';

const args = process.argv.slice(2);
const dirIndex = args.indexOf('--dir');
const outDir = resolve(dirIndex === -1 ? join(SKILL, 'references/raw-doc') : args[dirIndex + 1]);
const checkOnly = args.includes('--check');
const quiet = args.includes('--quiet');
const delay = Number(args.includes('--delay') ? args[args.indexOf('--delay') + 1] : 150);

/** Fetches a URL as text, with a descriptive non-browser UA. */
async function get(url) {
  const res = await fetch(url, {
    headers: { 'user-agent': 'babylite-skill-fetch/1.0 (+https://github.com/andares/babylite)' },
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res.text();
}

/** Decodes the HTML entities the site actually emits. */
function decode(text) {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

/** Collapses markup to readable text. */
function text(html) {
  return decode(
    html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(?:p|li|h\d|pre)>/gi, '\n')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Pulls the inner HTML of the first element matching `re`. */
function inner(html, re) {
  return re.exec(html)?.[1] ?? '';
}

/** Rewrites site-relative links to absolute ones so the snapshot reads offline and
 *  so the repository's relative-link check does not chase them. */
function absoluteLinks(markdown) {
  return markdown.replace(/\]\(\/(?!\/)([^)]*)\)/g, `](${SITE}/$1)`);
}

/** Reads the concept order (and chapter titles) from the home page cards. */
function readHome(html) {
  const chapters = [...html.matchAll(/<h2 class="chapter__title">([\s\S]*?)<\/h2>/g)].map((m) =>
    text(m[1]),
  );
  const cards = [];
  const parts = html.split('<article class="card"').slice(1);
  for (const part of parts) {
    const slug = inner(part, /data-slug="([^"]+)"/);
    const num = inner(part, /<span class="card__num">(\d+)<\/span>/);
    const title = text(inner(part, /<h3 class="card__title">([\s\S]*?)<\/h3>/));
    const category = inner(part, /data-category="([^"]+)"/);
    if (slug && num) cards.push({ slug, num, title, category });
  }
  return { chapters, cards };
}

/** Converts one concept page to the markdown shape the other snapshot uses. */
function convert(html, { num, slug, category }) {
  const title = text(inner(html, /<h1>([\s\S]*?)<\/h1>/));
  const kicker = text(inner(html, /<p class="hero__kicker">([\s\S]*?)<\/p>/)) || category;
  const tagline = text(inner(html, /<p class="card__tagline">([\s\S]*?)<\/p>/));
  const summary = text(inner(html, /<p class="card__text">([\s\S]*?)<\/p>/));
  const prompt = text(inner(html, /<code class="prompt__code">([\s\S]*?)<\/code>/));
  if (!title || !summary || !prompt) {
    throw new Error(`unexpected page shape (title=${!!title} summary=${!!summary} prompt=${!!prompt})`);
  }

  const guide = inner(html, /<div class="concept-guide">([\s\S]*?)<\/div><\/div>/);
  const sections = [];
  for (const section of guide.split('<section>').slice(1)) {
    const heading = text(inner(section, /<h2>([\s\S]*?)<\/h2>/));
    const code = inner(section, /<pre><code>([\s\S]*?)<\/code><\/pre>/);
    const prose = text(
      section.replace(/<pre>[\s\S]*?<\/pre>/g, '').replace(/<h2>([\s\S]*?)<\/h2>/, ''),
    );
    const links = [...section.matchAll(/<a href="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map(
      (m) => `- [${text(m[2]).replace(/ ↗$/, '')}](${m[1]})`,
    );
    // A section that is just a link list would otherwise print its labels twice.
    const labels = links.map((line) => line.replace(/^- \[(.*)\]\(.*\)$/, '$1')).join(' ');
    sections.push({
      heading,
      prose: prose.replace(/\s*↗\s*$/, '') === labels ? '' : prose,
      code: decode(code).trim(),
      links,
    });
  }

  const related = [...html.matchAll(/<a href="\/concepts\/([a-z0-9-]+)\/"><strong>([\s\S]*?)<\/strong><span>([\s\S]*?)<\/span><\/a>/g)].map(
    (m) => `- [${text(m[2])}](${SITE}/concepts/${m[1]}/) — ${text(m[3])}`,
  );

  const body = [
    `# ${title}`,
    '',
    `> ${kicker} · ${tagline}`,
    '',
    summary,
    '',
    '## Prompt bit',
    '',
    '```text',
    prompt,
    '```',
  ];
  for (const section of sections) {
    body.push('', `## ${section.heading}`, '');
    const parts = [];
    if (section.prose) parts.push(section.prose);
    if (section.code) parts.push(`\`\`\`text\n${section.code}\n\`\`\``);
    if (section.links.length > 0) parts.push(section.links.join('\n'));
    body.push(parts.join('\n\n'));
  }
  if (related.length > 0) body.push('', '## Related concepts', '', ...related);

  return {
    kicker,
    markdown: [
      '---',
      `title: ${JSON.stringify(title)}`,
      `source: ${JSON.stringify(`${SITE}/concepts/${slug}/`)}`,
      `section: ${JSON.stringify(kicker)}`,
      `number: "${num}"`,
      `fetched: "${new Date().toISOString().slice(0, 10)}"`,
      '---',
      '',
      absoluteLinks(body.join('\n')),
      '',
    ].join('\n'),
  };
}

function navIndex(entries) {
  const rows = entries.map(
    (entry) => `| ${entry.num} · ${entry.title} | [${entry.slug}.md](${entry.slug}.md) | <${SITE}/concepts/${entry.slug}/> | ${entry.kicker} |`,
  );
  return [
    `# Upstream navigation index (${entries.length} concepts)`,
    '',
    'Local snapshot of <https://gamedev-cheatsheet.com/> concept pages, fetched by',
    '`scripts/fetch-gamedev.mjs`. **Not redistributed**: this directory is git-ignored and',
    'excluded from the npm package. Personal reference copy only.',
    '',
    '| Concept | File | Source | Category |',
    '| --- | --- | --- | --- |',
    ...rows,
    '',
  ].join('\n');
}

const home = await get(`${SITE}/`);
const { cards } = readHome(home);
if (cards.length === 0) {
  console.error('fetch-gamedev: no concept cards found on the home page — markup changed?');
  process.exit(1);
}
if (!quiet) console.log(`fetch-gamedev: ${cards.length} concepts on the home page`);

const entries = [];
for (const [i, card] of cards.entries()) {
  const page = await get(`${SITE}/concepts/${card.slug}/`);
  let converted;
  try {
    converted = convert(page, card);
  } catch (error) {
    console.error(`fetch-gamedev: ${card.slug}: ${error.message}`);
    process.exit(1);
  }
  entries.push({ ...card, kicker: converted.kicker, markdown: converted.markdown });
  if (!quiet) console.log(`  ${card.num} ${card.slug}`);
  if (i < cards.length - 1) await new Promise((r) => setTimeout(r, delay));
}

if (checkOnly) {
  // Compare against what would be written, ignoring the `fetched:` date line and the
  // display-only `number:` line (upstream reorders concepts; the number is not identity).
  const stable = (md) => md.replace(/^(?:fetched|number): ".*"$/gm, (line) => `${line.split(':')[0]}: ""`);
  const problems = [];
  for (const entry of entries) {
    const file = join(outDir, `${entry.slug}.md`);
    if (!existsSync(file)) problems.push(`missing: ${entry.slug}`);
    else if (stable(readFileSync(file, 'utf8')) !== stable(entry.markdown)) {
      problems.push(`changed: ${entry.slug}`);
    }
  }
  if (existsSync(outDir)) {
    const expected = new Set(entries.map((entry) => `${entry.slug}.md`));
    for (const file of readdirSync(outDir).sort()) {
      if (!file.endsWith('.md') || file === '_nav-index.md') continue;
      if (!expected.has(file)) problems.push(`extra: ${file}`);
    }
  }
  if (problems.length === 0) {
    console.log(`fetch-gamedev: snapshot in ${outDir} is current`);
    process.exit(0);
  }
  console.log(`fetch-gamedev: snapshot in ${outDir} differs from upstream (${problems.length}):`);
  for (const problem of problems) console.log(`  - ${problem}`);
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
const expectedFiles = new Set(entries.map((entry) => `${entry.slug}.md`));
const removed = [];
for (const file of readdirSync(outDir).sort()) {
  if (file.endsWith('.md') && file !== '_nav-index.md' && !expectedFiles.has(file)) {
    rmSync(join(outDir, file));
    removed.push(file);
  }
}
for (const entry of entries) {
  writeFileSync(join(outDir, `${entry.slug}.md`), entry.markdown, 'utf8');
}
writeFileSync(join(outDir, '_nav-index.md'), navIndex(entries), 'utf8');

console.log(
  `fetch-gamedev: wrote ${entries.length} pages + _nav-index.md → ${outDir}` +
    (removed.length > 0 && !quiet ? `\n  removed ${removed.length} stale file(s): ${removed.join(', ')}` : '') +
    `\n  git-ignored and excluded from the npm package: a personal copy, not a redistribution.`,
);
