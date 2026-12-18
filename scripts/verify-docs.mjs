#!/usr/bin/env node
/**
 * Verifies the integrity of this skill collection.
 *
 * This repository ships several agent skills side by side under `skills/<name>/`.
 * The whole value of each skill is that an agent can follow a path written in one
 * document and land on the document that answers the question. Every check below
 * protects one of those promises:
 *
 *  1. The collection is laid out the way the `skills` CLI discovers it: NO root
 *     SKILL.md (a root skill shadows every nested one — verified against
 *     skills@1.7.6, which then reports "Found 1 skill").
 *  2. Each `skills/<name>/SKILL.md` frontmatter parses, keeps its required shape,
 *     and its `name` is kebab-case and equal to the directory name.
 *  3. Every doc page a `_nav-index.md` claims exists, and the counts agree
 *     (only for skills that ship a raw snapshot).
 *  4. Every `references/...` path written in inline code resolves against the
 *     skill that owns the file; root-level docs must use the full
 *     `skills/<name>/references/...` path instead.
 *  5. Every relative Markdown link resolves inside the repository.
 *  6. The retired `babylite/...` prefix never comes back.
 *  7. Each skill's snapshot date stays consistent with its own references/README.md.
 *  8. The published package stays consistent with the collection: name, the
 *     version shared with every SKILL.md `metadata.version`, `files` coverage,
 *     executable bins, and the pnpm-only toolchain.
 *  9. The README ships in both languages and the two halves link to each other.
 * 10. CHANGELOG.md exists and its newest version is the package version.
 *
 * Usage: node scripts/verify-docs.mjs
 */

import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SKILLS_DIR = join(ROOT, 'skills');
const failures = [];

/** Records a failure under a named check. */
function fail(check, message) {
  failures.push(`${check}: ${message}`);
}

/** Lists every file under `dir` recursively, as repository-relative POSIX paths. */
function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.isFile()) out.push(relative(ROOT, full).split(sep).join('/'));
  }
  return out;
}

const allFiles = walk(ROOT).sort();
const markdownFiles = allFiles.filter((p) => p.endsWith('.md'));

if (markdownFiles.length === 0) {
  console.error('verify-docs: no markdown files found under', ROOT);
  process.exit(1);
}

/** Removes fenced code blocks so examples and directory trees are not parsed as links. */
function stripFences(text) {
  return text.replace(/^([ \t]*)(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1?\2[^\n]*$/gm, '');
}

/** Reads a markdown file and returns its content plus the fence-free variant. */
function loadMarkdown(relPath) {
  const raw = readFileSync(join(ROOT, relPath), 'utf8');
  return { raw, prose: stripFences(raw) };
}

const pkgPath = join(ROOT, 'package.json');
let pkg;
try {
  pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
} catch {
  fail('package', 'package.json is missing or not valid JSON');
}

// ------------------------------------------------------------ 1. layout / skills

if (existsSync(join(ROOT, 'SKILL.md'))) {
  fail(
    'layout',
    'a root SKILL.md shadows every skill under skills/ — the skills CLI then finds only that one',
  );
}

const skillNames = existsSync(SKILLS_DIR)
  ? readdirSync(SKILLS_DIR, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && existsSync(join(SKILLS_DIR, entry.name, 'SKILL.md')))
      .map((entry) => entry.name)
      .sort()
  : [];

if (skillNames.length === 0) {
  fail('layout', 'skills/ contains no <name>/SKILL.md');
}

/** Maps a markdown file to the skill that owns it, if any. */
function ownerSkill(relPath) {
  const match = /^skills\/([^/]+)\//.exec(relPath);
  return match === null ? undefined : match[1];
}

// ------------------------------------------------- 2/3/7. per-skill frontmatter, inventory

for (const name of skillNames) {
  const skillRel = `skills/${name}/SKILL.md`;
  const skill = loadMarkdown(skillRel);
  const frontmatter = /^---\n([\s\S]*?)\n---/.exec(skill.raw);
  if (frontmatter === null) {
    fail('frontmatter', `${skillRel} does not start with a YAML frontmatter block`);
  } else {
    const block = frontmatter[1];
    const declared = /^name:[ \t]*(.+?)[ \t]*$/m.exec(block)?.[1];
    const description = /^description:[ \t]*(.+?)[ \t]*$/m.exec(block)?.[1];
    if (declared === undefined) fail('frontmatter', `${skillRel} is missing required \`name\``);
    else if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(declared)) {
      fail('frontmatter', `${skillRel} \`name: ${declared}\` is not kebab-case`);
    } else if (declared !== name) {
      fail('frontmatter', `${skillRel} \`name: ${declared}\` must equal its directory name \`${name}\``);
    }
    if (description === undefined) {
      fail('frontmatter', `${skillRel} is missing required \`description\``);
    } else if (description.length > 1024) {
      fail(
        'frontmatter',
        `${skillRel} description is ${description.length} chars; keep trigger text under 1024`,
      );
    }
    for (const field of ['whenToUse', 'metadata']) {
      if (!new RegExp(`^${field}:`, 'm').test(block)) {
        fail('frontmatter', `${skillRel} is missing expected \`${field}\``);
      }
    }
    // The version lives in package.json; every skill repeats it so an installed
    // skill can report which collection release it came from.
    const version = /^\s*version:[ \t]*"?([^"\s]+)"?[ \t]*$/m.exec(block)?.[1];
    if (pkg !== undefined && version !== pkg.version) {
      fail(
        'package',
        `${skillRel} metadata.version (${version ?? 'missing'}) != package.json version (${pkg.version})`,
      );
    }
    // The snapshot date, when a skill has one, must also appear in its own
    // references/README.md — that is where a reader checks freshness.
    const snapshot = /^\s*docs-snapshot:[ \t]*"?([0-9]{4}-[0-9]{2}-[0-9]{2})"?[ \t]*$/m.exec(block)?.[1];
    if (snapshot !== undefined) {
      const provenance = `skills/${name}/references/README.md`;
      if (!existsSync(join(ROOT, provenance))) {
        fail('snapshot-date', `${skillRel} declares docs-snapshot but ${provenance} is missing`);
      } else if (!loadMarkdown(provenance).raw.includes(snapshot)) {
        fail('snapshot-date', `${provenance} does not mention the snapshot date ${snapshot}`);
      }
    }
  }

  // A skill without a first-hop index is a pile of files, not a lookup protocol.
  const indexRel = `skills/${name}/references/INDEX.md`;
  if (!existsSync(join(ROOT, indexRel))) {
    fail('layout', `${indexRel} is missing (each skill needs a first-hop index)`);
  } else if (!skill.raw.includes(`references/INDEX.md`)) {
    fail('layout', `${skillRel} never points at references/INDEX.md`);
  }

  // Raw-doc inventory is optional: some skills keep only distilled notes and
  // fetch the upstream text locally on demand (see scripts/fetch-*.mjs).
  const rawDir = join(SKILLS_DIR, name, 'references/raw-doc');
  if (existsSync(rawDir)) {
    const prefix = `skills/${name}/references/raw-doc/`;
    const pages = walk(rawDir)
      .filter((p) => p.endsWith('.md') && !p.endsWith('/_nav-index.md'))
      .map((p) => p.slice(prefix.length));
    const navRel = `${prefix}_nav-index.md`;
    if (!existsSync(join(ROOT, navRel))) {
      fail('raw-doc', `${navRel} is missing`);
    } else {
      // Rows look like: `| Welcome | [00-welcome.md](00-welcome.md) | <https://…> |`
      const navRows = [...loadMarkdown(navRel).prose.matchAll(/^\|[^|\n]*\|\s*\[[^\]]+\]\(([^)]+)\)/gm)]
        .length;
      if (navRows !== pages.length) {
        fail('raw-doc', `${navRel} maps ${navRows} pages but ${pages.length} snapshots exist`);
      }
    }
  }
}

// ------------------------------------------ 4b. upstream snapshot stays private

// Engine recipes are illustrative only: this repository has no Unity or Godot
// environment, so every recipe file must keep saying so (AGENTS.md convention 16).
for (const relPath of markdownFiles.filter(
  (p) => p.startsWith('skills/gamedev-cheatsheet/references/engines/') && p.endsWith('.md'),
)) {
  if (!loadMarkdown(relPath).raw.includes('编译验证')) {
    fail('engines', `${relPath} must keep the "not compiled" disclaimer (编译验证)`);
  }
}

// gamedev-cheatsheet concepts are identified by slug, never by upstream order
// number (upstream reorders its list; AGENTS.md convention 18).
const GD_CONCEPTS = 'skills/gamedev-cheatsheet/references/concepts/';
for (const relPath of markdownFiles.filter((p) => p.startsWith(GD_CONCEPTS))) {
  const base = relPath.slice(GD_CONCEPTS.length);
  if (/^\d/.test(base)) {
    fail('gamedev', `${relPath} must be named by slug, without a numeric prefix`);
  }
}

// gamedev-cheatsheet.com has no reuse license (AGENTS.md convention 15). The fetched
// snapshot may exist locally, but it must never enter git or the npm tarball; `files`
// in package.json is a whitelist and would otherwise pull `skills/**` in wholesale.
const FETCHED_SNAPSHOT = 'skills/gamedev-cheatsheet/references/raw-doc/';
if (existsSync(join(ROOT, FETCHED_SNAPSHOT))) {
  const gitignored =
    existsSync(join(ROOT, '.gitignore')) &&
    readFileSync(join(ROOT, '.gitignore'), 'utf8').includes(FETCHED_SNAPSHOT);
  if (!gitignored) fail('copyright', `.gitignore must ignore ${FETCHED_SNAPSHOT}`);
  // `files` in package.json is a whitelist, and npm lets it override every ignore
  // file (verified: .npmignore does not exclude a whitelisted directory), so the only
  // thing that actually keeps the snapshot out of the tarball is not listing it.
  const shipped = (pkg?.files ?? []).some((entry) => {
    const dir = entry.replace(/\/$/, '');
    return FETCHED_SNAPSHOT === dir || FETCHED_SNAPSHOT.startsWith(`${dir}/`);
  });
  if (shipped) {
    fail('copyright', `package.json "files" would publish ${FETCHED_SNAPSHOT}; list subdirectories instead`);
  }
}

// ------------------------------------------- 4. inline `references/...` path mentions

const BACKTICKED = /`([^`\n]+)`/g;
for (const relPath of markdownFiles) {
  const { prose } = loadMarkdown(relPath);
  const owner = ownerSkill(relPath);
  for (const match of prose.matchAll(BACKTICKED)) {
    const token = match[1].trim();
    if (!token.startsWith('references/')) continue;
    if (/[*<>]/.test(token)) continue; // glob or placeholder, not a concrete path

    // The fetched upstream snapshot is *designed* to be absent until someone runs
    // scripts/fetch-gamedev.mjs, so a clean checkout must still verify.
    const tokenNormalized = token.replace(/\/$/, '');
    if (owner !== undefined) {
      const asPath = `skills/${owner}/${tokenNormalized}`;
      if (`${asPath}/`.startsWith(FETCHED_SNAPSHOT)) continue;
    }

    if (owner === undefined) {
      // Root-level docs describe the whole collection: `references/INDEX.md` is fine when
      // some skill provides it; matching none at all is a real broken path.
      const provided = skillNames.some((name) => existsSync(resolve(SKILLS_DIR, name, tokenNormalized)));
      if (!provided) {
        fail('path-mention', `${relPath} references \`${token}\` but no skills/<name>/ provides it`);
      }
      continue;
    }
    const target = resolve(ROOT, `skills/${owner}`, tokenNormalized);
    if (!existsSync(target)) {
      fail('path-mention', `${relPath} references missing \`${token}\``);
    } else if (token.endsWith('/') && !statSync(target).isDirectory()) {
      fail('path-mention', `${relPath} treats file \`${token}\` as a directory`);
    }
  }
}

// ------------------------------------------------------- 5. relative Markdown links

const LINK = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
for (const relPath of markdownFiles) {
  const { prose } = loadMarkdown(relPath);
  for (const match of prose.matchAll(LINK)) {
    const target = match[1];
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(target)) continue; // external or same-page anchor
    const [pathPart] = target.split('#');
    if (pathPart === '') continue;
    const resolved = resolve(ROOT, dirname(relPath), decodeURIComponent(pathPart));
    if (!resolved.startsWith(ROOT + sep) && resolved !== ROOT) {
      fail('link', `${relPath} links outside the repository: ${target}`);
    } else if (!existsSync(resolved)) {
      fail('link', `${relPath} links missing target: ${target}`);
    }
  }
}

// ------------------------------------------------------- 6. retired path prefix

for (const relPath of markdownFiles) {
  const { raw } = loadMarkdown(relPath);
  for (const bad of ['babylite/quickref/', 'babylite/raw-doc/']) {
    if (raw.includes(bad)) {
      fail('stale-prefix', `${relPath} still uses the retired ${bad} prefix`);
    }
  }
}

// ---------------------------------------- 8. published package / collection sync

if (pkg !== undefined) {
  if (pkg.name !== '@andares/babylite') {
    fail('package', `package name is ${JSON.stringify(pkg.name)}, expected "@andares/babylite"`);
  }
  if (!/^\d+\.\d+\.\d+$/.test(pkg.version ?? '')) {
    fail('package', `package version is not X.Y.Z: ${JSON.stringify(pkg.version)}`);
  }
  if (pkg.license !== 'MIT' || !existsSync(join(ROOT, 'LICENSE'))) {
    fail('package', 'license must be MIT and LICENSE must exist');
  }
  for (const field of ['description', 'repository']) {
    if (pkg[field] === undefined) fail('package', `package.json is missing \`${field}\``);
  }
  // Every shipped path must exist, and the whole collection must be shipped.
  for (const entry of pkg.files ?? []) {
    if (!existsSync(join(ROOT, entry))) {
      fail('package', `package.json "files" lists missing path: ${entry}`);
    }
  }
  // Every published skill file must be reachable from `files`. This is what keeps a new
  // `references/` subdirectory from silently not shipping — and what keeps the fetched
  // snapshot out, since no entry covers it.
  const covers = (relPath) =>
    (pkg.files ?? []).some((entry) => {
      const dir = entry.replace(/\/$/, '');
      return relPath === dir || relPath.startsWith(`${dir}/`);
    });
  for (const name of skillNames) {
    const shipped = allFiles.filter(
      (p) => p.startsWith(`skills/${name}/`) && !p.startsWith(FETCHED_SNAPSHOT),
    );
    const missing = shipped.filter((p) => !covers(p));
    if (missing.length > 0) {
      fail('package', `package.json "files" does not ship ${missing.slice(0, 3).join(', ')}`);
    }
  }
  for (const name of skillNames) {
    for (const required of [`SKILL.md`, `references/INDEX.md`]) {
      if (!existsSync(join(SKILLS_DIR, name, required))) {
        fail('package', `skills/${name}/${required} is missing`);
      }
    }
  }
  for (const [name, target] of Object.entries(pkg.bin ?? {})) {
    const binPath = join(ROOT, target);
    if (!existsSync(binPath)) fail('package', `bin "${name}" points at missing ${target}`);
    else if ((statSync(binPath).mode & 0o111) === 0) {
      fail('package', `bin "${name}" (${target}) is not executable`);
    }
  }
  // pnpm-only toolchain: the pinned manager and its lockfile must both be
  // present, so a stray npm install cannot reintroduce a second lockfile.
  if (!/^pnpm@\d+\.\d+\.\d+$/.test(pkg.packageManager ?? '')) {
    fail('package', `packageManager must pin pnpm, got ${JSON.stringify(pkg.packageManager)}`);
  }
  if (!existsSync(join(ROOT, 'pnpm-lock.yaml'))) {
    fail('package', 'pnpm-lock.yaml is missing (run `pnpm install`)');
  }
  if (existsSync(join(ROOT, 'package-lock.json')) || existsSync(join(ROOT, 'yarn.lock'))) {
    fail('package', 'a foreign lockfile (package-lock.json / yarn.lock) is present');
  }
}

// ------------------------------------------------- 9. bilingual README pair

// The README is the front door for people, and it ships in two languages. A
// missing half, or a half that no longer links to the other, is how the pair
// silently drifts apart — so both are checked here rather than trusted.
const README_PAIR = [
  { file: 'README.md', other: 'README.zh-CN.md' },
  { file: 'README.zh-CN.md', other: 'README.md' },
];
for (const { file, other } of README_PAIR) {
  if (!existsSync(join(ROOT, file))) {
    fail('readme', `${file} is missing (the README ships in both languages)`);
    continue;
  }
  // Accept `](other)`, `](./other)` and anchors: `](./other#section)`.
  const escaped = other.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const linked = new RegExp(`\\]\\(\\.?/?${escaped}(?:#[^)]*)?\\)`).test(loadMarkdown(file).raw);
  if (!linked) {
    fail('readme', `${file} does not link to ${other}`);
  }
}

// ------------------------------------------------- 10. changelog top entry

// `pnpm release` prepends a CHANGELOG section for every version, so the top
// entry must be the version being published — otherwise the release commit is
// missing its history entry (and `prepublishOnly` runs this check, so the
// publish would stop).
const pkgVersion = pkg?.version;
if (!existsSync(join(ROOT, 'CHANGELOG.md'))) {
  fail('changelog', 'CHANGELOG.md is missing (every release prepends a section)');
} else {
  const top = /^## \[(\d+\.\d+\.\d+)\]/m.exec(readFileSync(join(ROOT, 'CHANGELOG.md'), 'utf8'))?.[1];
  if (top === undefined) {
    fail('changelog', 'CHANGELOG.md has no `## [x.y.z]` section');
  } else if (pkgVersion !== undefined && top !== pkgVersion) {
    fail('changelog', `CHANGELOG.md tops out at ${top} but package.json is ${pkgVersion}`);
  }
}

// ---------------------------------------------------------------------- report

if (failures.length > 0) {
  console.error(`verify-docs: ${failures.length} failure(s)\n`);
  for (const line of failures) console.error(`  - ${line}`);
  process.exit(1);
}
console.log(
  `verify-docs: OK — ${skillNames.length} skills (${skillNames.join(', ')}), ` +
    `${markdownFiles.length} markdown files, all references resolve, package consistent.`,
);
