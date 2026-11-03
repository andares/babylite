#!/usr/bin/env node
/**
 * babylite — install the skills in this collection into an agent's skill directory.
 *
 *   npx @andares/babylite install                  # all skills → ~/.agents/skills/<name>
 *   npx @andares/babylite install babylite         # just one skill
 *   npx @andares/babylite install --project        # → ./.agents/skills/<name>
 *   npx @andares/babylite install babylite --to <dir>   # exact destination directory
 *   npx @andares/babylite list                     # what this collection ships
 *   npx @andares/babylite paths                    # show candidate skill roots
 *
 * Why this exists: npm installs into `node_modules/`, which no agent scans for
 * skills. This command copies each skill bundle (SKILL.md + references/) into a
 * directory the agent actually reads. It only ever writes to the target
 * directory, never executes anything from the bundle, refuses to overwrite a
 * directory it did not create unless `--force` is passed, and refuses to write
 * through a symlink (a link already *is* an installation — see `install`).
 *
 * The alternative install path needs no npm at all:
 *   npx skills add andares/babylite --skill babylite
 */
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readlinkSync,
  readdirSync,
  realpathSync,
  rmSync,
  statSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKILLS_DIR = join(ROOT, 'skills');

const C = {
  reset: '\x1b[0m',
  dim: '\x1b[2m',
  bold: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
};

// Candidate roots, matching what the skills CLI and DSH discover.
const ROOTS = [
  { label: '全局（推荐）', path: join(homedir(), '.agents', 'skills') },
  { label: '全局 DSH', path: join(homedir(), '.dsh', 'skills') },
  { label: 'Claude Code', path: join(homedir(), '.claude', 'skills') },
  { label: '项目', path: join(process.cwd(), '.agents', 'skills') },
  { label: '项目 DSH', path: join(process.cwd(), '.dsh', 'skills') },
];

/** Every installable skill shipped by this package, sorted by name. */
function listSkills() {
  if (!existsSync(SKILLS_DIR)) return [];
  return readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(SKILLS_DIR, entry.name, 'SKILL.md')))
    .map((entry) => entry.name)
    .sort();
}

const SKILLS = listSkills();
const SKILL_NAMES = SKILLS.join(' | ') || '(none)';

function usage(exitCode) {
  const out = exitCode === 0 ? console.log : console.error;
  out(
    `${C.bold}babylite${C.reset} — install the skills in this collection\n\n` +
      `Usage:\n` +
      `  babylite install [<skill>…] [--project] [--to <dir>] [--force] [--dry-run]\n` +
      `  babylite list\n` +
      `  babylite paths\n` +
      `  babylite --version | --help\n\n` +
      `Skills: ${SKILL_NAMES}\n\n` +
      `Options:\n` +
      `  --skill <name>  install this skill (repeatable); defaults to every skill\n` +
      `  --all           install every skill (the default)\n` +
      `  --project       install into ./.agents/skills/<skill> instead of the home directory\n` +
      `  --to <dir>      install into exactly this directory (single skill only)\n` +
      `  --force         overwrite an existing installation\n` +
      `  --dry-run       print what would happen without writing anything\n\n` +
      `A symlinked target is refused: a link already is an installation, and copying\n` +
      `through it would rewrite — or delete — whatever sits behind the link.\n\n` +
      `Or install without npm:  npx skills add andares/babylite --skill ${SKILLS[0] ?? '<name>'}\n`,
  );
  process.exit(exitCode);
}

/** Reads the frontmatter `description` of a skill, for `babylite list`. */
function describe(name) {
  try {
    const raw = readFileSync(join(SKILLS_DIR, name, 'SKILL.md'), 'utf8');
    const block = /^---\n([\s\S]*?)\n---/.exec(raw)?.[1] ?? '';
    const description = /^description:[ \t]*"?(.+?)"?[ \t]*$/m.exec(block)?.[1] ?? '';
    return description.length > 110 ? `${description.slice(0, 107)}…` : description;
  } catch {
    return '';
  }
}

/** True when `dir` looks like a previous install of the skill named `name`. */
function isOwnInstall(dir, name) {
  const skillPath = join(dir, 'SKILL.md');
  if (!existsSync(skillPath)) return false;
  try {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`^name:[ \\t]*${escaped}[ \\t]*$`, 'm').test(readFileSync(skillPath, 'utf8'));
  } catch {
    return false;
  }
}

/** lstat that does not throw: undefined when `path` does not exist at all. */
function lstatOrUndefined(path) {
  try {
    return lstatSync(path);
  } catch {
    return undefined;
  }
}

function install(skill, target, { force, dryRun, retry }) {
  const source = join(SKILLS_DIR, skill);
  if (!existsSync(join(source, 'SKILL.md'))) {
    console.error(`${C.red}skills/${skill}/SKILL.md not found under ${ROOT}.${C.reset}`);
    process.exit(1);
  }

  const existing = lstatOrUndefined(target);

  // A symlinked target already *is* an installation — usually a git checkout kept
  // live by `git pull` (see the README). Copying into it would silently rewrite
  // that checkout, and when the link points back at this very bundle the copy
  // would delete its own source. Refuse rather than guess.
  if (existing?.isSymbolicLink()) {
    let points = readlinkSync(target);
    try {
      points = realpathSync(target);
    } catch {
      points += ' (broken link)'; // dangling: keep the raw link text
    }
    console.error(
      `${C.red}${target} is a symlink → ${points}${C.reset}\n` +
        `  A link already works as an installation: the agent reads whatever it points at, so there\n` +
        `  is nothing to copy. Update that directory itself (e.g. \`git pull\`). If you do want a\n` +
        `  standalone copy instead, drop the link first:\n` +
        `    rm ${target}\n` +
        `    ${retry}`,
    );
    process.exit(1);
  }
  if (existing !== undefined && !existing.isDirectory()) {
    console.error(`${C.red}${target} exists and is not a directory.${C.reset}`);
    process.exit(1);
  }
  // Installing onto the bundle's own source tree would delete the files it is
  // about to copy; catch that here instead of failing half-way through.
  if (existing !== undefined && realpathSync(target) === realpathSync(source)) {
    console.error(
      `${C.red}${target} is this skill's own source directory.${C.reset}\n` +
        `  Nothing to install — the bundle is already there.`,
    );
    process.exit(1);
  }

  const exists = existing !== undefined;
  if (exists && !force && !isOwnInstall(target, skill)) {
    const entries = readdirSync(target).length;
    console.error(
      `${C.red}${target} already exists${entries > 0 ? ' and is not empty' : ''} and was not ` +
        `created by this installer.${C.reset}\n  Re-run with --force to overwrite it.`,
    );
    process.exit(1);
  }

  // Everything a skill installs is its own directory: SKILL.md + references/.
  const entries = readdirSync(source);
  const files = entries.flatMap((entry) => collect(join(source, entry)));
  if (dryRun) {
    console.log(`  ${C.dim}${skill}${C.reset} ${source} → ${target} (${files.length} files)`);
    return;
  }

  mkdirSync(target, { recursive: true });
  for (const entry of entries) {
    const from = join(source, entry);
    const to = join(target, entry);
    if (statSync(from).isDirectory()) {
      rmSync(to, { recursive: true, force: true });
      cpSync(from, to, { recursive: true });
    } else {
      cpSync(from, to);
    }
  }

  console.log(`${C.green}✅ Installed ${skill} → ${target}${C.reset}`);
  console.log(`${C.dim}   ${files.length} files · restart or refresh your agent session to pick it up.${C.reset}`);
}

/** Lists file paths under `path` (a file yields itself) for dry-run reporting. */
function collect(path) {
  if (!existsSync(path)) return [];
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path, { withFileTypes: true }).flatMap((entry) =>
    collect(join(path, entry.name)),
  );
}

const args = process.argv.slice(2);
const command = args[0];
const flags = args.slice(1).filter((a) => a.startsWith('--'));
const toIndex = args.indexOf('--to');
const toValue = toIndex === -1 ? undefined : args[toIndex + 1];
// `--skill <name>` consumes the next word, so it must not be mistaken for a positional skill.
const skillFlagIndexes = args.flatMap((a, i) => (a === '--skill' ? [i] : []));
const skillFlagValues = skillFlagIndexes.map((i) => args[i + 1]).filter((v) => v !== undefined && !v.startsWith('--'));
const positionalSkills = args
  .slice(1)
  .filter((a, i) => {
    if (a.startsWith('--')) return false;
    const absolute = i + 1;
    if (skillFlagIndexes.some((idx) => idx + 1 === absolute) || toIndex + 1 === absolute) return false;
    return true;
  });

if (command === '--version' || command === '-v') {
  // A missing or malformed package.json should read as one clear line, not a stack trace.
  try {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    console.log(pkg.version);
    process.exit(0);
  } catch (error) {
    console.error(`${C.red}Could not read package.json next to this script: ${error.message}${C.reset}`);
    process.exit(1);
  }
}
if (command === undefined || command === '--help' || command === '-h' || command === 'help') {
  usage(command === undefined ? 1 : 0);
}
if (command === 'list') {
  if (SKILLS.length === 0) {
    console.error(`${C.red}No skills found under ${SKILLS_DIR}.${C.reset}`);
    process.exit(1);
  }
  for (const name of SKILLS) console.log(`  ${C.bold}${name}${C.reset}\n    ${C.dim}${describe(name)}${C.reset}`);
  process.exit(0);
}
if (command === 'paths') {
  for (const root of ROOTS) {
    const mark = existsSync(root.path) ? `${C.green}exists${C.reset}` : `${C.dim}absent${C.reset}`;
    console.log(`  ${root.label.padEnd(14)} ${root.path}  ${mark}`);
  }
  process.exit(0);
}
if (command !== 'install') {
  console.error(`${C.red}Unknown command: ${command}${C.reset}\n`);
  usage(1);
}
const unknown = flags.filter(
  (f) => !['--project', '--force', '--dry-run', '--to', '--skill', '--all'].includes(f),
);
if (unknown.length > 0 || (toIndex !== -1 && toValue === undefined) || (skillFlagIndexes.length > 0 && skillFlagValues.length === 0)) {
  console.error(`${C.red}Unknown or incomplete option: ${unknown[0] ?? '--to <dir>'}${C.reset}\n`);
  usage(1);
}

// Selection: explicit names win; otherwise every skill in the collection.
const requested = [...positionalSkills, ...skillFlagValues].filter((a) => a !== 'all');
const selected = requested.length > 0 ? requested : SKILLS;
const missing = selected.filter((name) => !SKILLS.includes(name));
if (missing.length > 0) {
  console.error(`${C.red}Unknown skill: ${missing.join(', ')}${C.reset}\n  Available: ${SKILL_NAMES}\n`);
  process.exit(1);
}

if (toValue !== undefined && selected.length > 1) {
  console.error(
    `${C.red}--to needs exactly one skill, got ${selected.length} (${selected.join(', ')}).${C.reset}\n` +
      `  Pick one:  babylite install ${selected[0]} --to <dir>\n` +
      `  Or install all into the shared root:  babylite install --project`,
  );
  process.exit(1);
}

const dryRun = flags.includes('--dry-run');
if (dryRun) console.log(`${C.dim}--dry-run -- nothing written.${C.reset}`);
for (const skill of selected) {
  const base = flags.includes('--project') ? process.cwd() : homedir();
  const target = toValue !== undefined ? resolve(toValue) : join(base, '.agents', 'skills', skill);
  install(skill, target, {
    force: flags.includes('--force'),
    dryRun,
    retry: retryCommand(skill, toValue, flags),
  });
}
if (dryRun) console.log(`${C.dim}   ${selected.length} skill(s) would be installed.${C.reset}`);

/** The same install command, for the "drop the symlink then re-run" hint. */
function retryCommand(skill, toValue, flags) {
  if (toValue !== undefined) return `npx @andares/babylite install ${skill} --to ${toValue}`;
  return `npx @andares/babylite install ${skill}${flags.includes('--project') ? ' --project' : ''}`;
}
