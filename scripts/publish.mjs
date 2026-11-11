#!/usr/bin/env node
/**
 * One-command release for @andares/babylite.
 *
 * This repository uses **pnpm only** for its own tooling — every command below
 * is the pnpm form (see AGENTS.md). The package is still *published to the npm
 * registry*; "pnpm" is the package manager, "npm" is the registry. End-user
 * install snippets elsewhere in the repo keep their `npx` form on purpose.
 *
 *   pnpm release patch   # 1.0.1 → 1.0.2
 *   pnpm release minor   # 1.0.1 → 1.1.0   (patch zeroed)
 *   pnpm release major   # 1.0.1 → 2.0.0   (minor + patch zeroed)
 *
 * Exactly one of `major | minor | patch` is required. A higher-level bump
 * zeroes every lower level. Flags: `--dry-run` (plan only), `--prepare-only`
 * (stop after the local commit + tag), `--no-wait` (push and return without
 * waiting for npm), `--force-publish` (ignore the origin identity check), and
 * `--yes` (accepted for compatibility only — see below).
 *
 * `--no-push` is intentionally rejected: its old meaning was "publish locally
 * without pushing", which would bypass OIDC and provenance. Use
 * `--prepare-only` when the tag should not be pushed yet.
 *
 * HUMAN-ONLY (see AGENTS.md): who may run a release is a **rule, not a lock**.
 * There used to be a terminal check plus a confirmation prompt here; both were
 * removed on the owner's instruction — one friction point per release cost more
 * than the mistake it guarded against. Agents may run `--dry-run` and
 * `--prepare-only`, but never the pushing form of `pnpm release`, `git push`,
 * or anything else that changes public state; that prohibition lives in
 * AGENTS.md, which is what agents read before touching this repository.
 *
 * Flow:
 *   validate args → warn on dirty git tree (non-blocking)
 *   → gate: `scripts/verify-docs.mjs` + tarball sanity check
 *   → 递增 package.json 与每个 skills/<name>/SKILL.md 的 metadata.version
 *     （三者必须保持一致）
 *     + prepend the release section to CHANGELOG.md (commit subjects since the
 *     previous tag — the same range GitHub summarises for the Release)
 *   → git commit `chore: release vX.Y.Z` + tag `vX.Y.Z`
 *     (via scripts/tag-current.mjs — skips if the tag already exists)
 *   → `git push origin <branch> refs/tags/vX.Y.Z`  ← 这一下就是「发版」
 *   → GitHub Actions `.github/workflows/publish.yml` 用 OIDC 发布到 npm
 *     （无 npm token、无发布时 2FA、自动 provenance）
 *   → 轮询 npm，确认版本与 provenance 都已落地（`--no-wait` 可跳过）
 *   → 确认后调用 `scripts/github-release.mjs` 创建 GitHub Release
 *     （best-effort；未设 token / 已存在 / 失败都只警告不中止，
 *     事后可用 `pnpm gh-release vX.Y.Z` 补建）。
 *
 * 发版语义：**tag 是发版意图，CI 是发版执行**。本脚本不再直接写 registry；
 * 本地 npm token 只保留读取与应急 staging（`npm stage publish`）。因此
 * `git push` 失败就是发版失败（tag 不上去，工作流不会触发），必须中止。
 *
 * 发布前会先 `git push --dry-run`：push 不通就不该产生 release commit 和 tag。
 *
 * Why both a registry release and a git push: the registry keeps the versioned
 * artifact, while skills.sh indexes the **public GitHub repository** and needs
 * the bumped `skills/<name>/SKILL.md` on the default branch to serve
 * `npx skills add andares/babylite --skill <name>`.
 *
 * Notes:
 *  - Git commit + tag are part of the preparation. The only network write
 *    before CI is the branch + tag push; npm publishing happens in Actions.
 *  - The published tarball ships every `skills/<name>/` bundle, `AGENTS.md`, and
 *    `bin/` (package.json "files"); `scripts/` is never published.
 *  - GitHub Release 需要 fine-grained token（Contents: write），存于
 *    GITHUB_TOKEN 环境变量；创建失败不影响已推送的 tag 与 npm 发布。
 *  - `--no-wait` 不等 npm，也不自动建 Release；CI 绿色后用
 *    `pnpm gh-release vX.Y.Z` 补建。
 *  - 应急（CI 不可用）：`pnpm pack` 后 `npm stage publish <tgz>`（staging，
 *    需要本地 token + 2FA；不要用它替代正常发版）。
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PKG_PATH = join(ROOT, 'package.json');
const SKILLS_DIR = join(ROOT, 'skills');

/** Every `skills/<name>/SKILL.md` in the collection — each repeats the package version. */
function skillEntryPoints() {
  if (!existsSync(SKILLS_DIR)) return [];
  return readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(SKILLS_DIR, entry.name, 'SKILL.md')))
    .map((entry) => `skills/${entry.name}/SKILL.md`)
    .sort();
}

const SKILL_PATHS = skillEntryPoints();
const BUMPS = ['major', 'minor', 'patch'];

const C = {
  reset: '\x1b[0m',
  dim: '\x1b[2m',
  bold: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
};

// pnpm forwards a literal `--` through to the script (npm strips it), so drop it
// and accept both `pnpm release patch --dry-run` and `... patch -- --dry-run`.
const args = process.argv.slice(2).filter((a) => a !== '--');
const flags = args.filter((a) => a.startsWith('--'));
const positional = args.filter((a) => !a.startsWith('--'));
const dryRun = flags.includes('--dry-run');
const prepareOnly = flags.includes('--prepare-only');
const noWait = flags.includes('--no-wait');
const forcePublish = flags.includes('--force-publish');

const KNOWN = [
  '--dry-run',
  '--prepare-only',
  '--no-push',
  '--no-wait',
  '--force-publish',
  '--yes',
];
const UNKNOWN = flags.filter((f) => !KNOWN.includes(f));
if (!BUMPS.includes(positional[0]) || positional.length !== 1 || UNKNOWN.length > 0) {
  console.error(
    `${C.red}${C.bold}Usage: pnpm release <${BUMPS.join('|')}> [--dry-run] [--prepare-only] [--no-wait] [--force-publish] [--yes]${C.reset}` +
      `\n  Bump, commit and tag a release, push the tag, and let GitHub Actions publish it.` +
      `\n  --dry-run        preview the plan without changing anything.` +
      `\n  --prepare-only   stop after the local commit + tag; print the push command.` +
      `\n  --no-wait        push and return without polling npm or creating a Release.` +
      `\n  --force-publish  release even when origin does not match package.json repository.url.` +
      `\n  --yes            accepted for compatibility; a release no longer asks or checks anything.`,
  );
  process.exit(1);
}
if (flags.includes('--no-push')) {
  console.error(
    `${C.red}--no-push used to publish locally without pushing; that path bypasses OIDC.${C.reset}` +
      `\n  Use --prepare-only to stop after the local commit + tag without publishing.`,
  );
  process.exit(1);
}
if (prepareOnly && noWait) {
  console.error(`${C.red}--prepare-only and --no-wait cannot be used together.${C.reset}`);
  process.exit(1);
}
const bump = positional[0];

let pkg;
try {
  pkg = JSON.parse(readFileSync(PKG_PATH, 'utf8'));
} catch {
  console.error(`${C.red}package.json is missing or not valid JSON: ${PKG_PATH}${C.reset}`);
  process.exit(1);
}
const current = pkg.version;
if (typeof current !== 'string' || !/^\d+\.\d+\.\d+$/.test(current)) {
  console.error(`${C.red}Unexpected package.json version: ${JSON.stringify(current)}${C.reset}`);
  process.exit(1);
}

const [maj, min, pat] = current.split('.').map(Number);
let next;
if (bump === 'major') next = `${maj + 1}.0.0`;
else if (bump === 'minor') next = `${maj}.${min + 1}.0`;
else next = `${maj}.${min}.${pat + 1}`;

// GitHub owner/repo (for the REST API), parsed from package.json repository.url.
const repoMatch = pkg.repository?.url?.match(/github\.com[/:]([^/]+)\/([^/.]+?)(?:\.git)?$/);
const ghRepo = repoMatch ? `${repoMatch[1]}/${repoMatch[2]}` : 'andares/babylite';

console.log(
  `${C.dim}release${C.reset} ${C.bold}${current}${C.reset} → ${C.bold}${C.green}${next}${C.reset} (${bump})`,
);

function step(label) {
  console.log(`\n${C.dim}▸${C.reset} ${C.bold}${label}${C.reset}`);
}

function run(cmd, cmdArgs, opts = {}) {
  const res = spawnSync(cmd, cmdArgs, { stdio: 'inherit', cwd: ROOT, ...opts });
  if (res.status !== 0 && !opts.allowFailure) {
    console.error(`${C.red}Failed: ${cmd} ${cmdArgs.join(' ')}${C.reset}`);
    process.exit(res.status ?? 1);
  }
  return res;
}

const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
const git = process.platform === 'win32' ? 'git.exe' : 'git';
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** Interpret every shape returned by `npm view ... dist.attestations --json`. */
function hasAttestation(raw) {
  const text = (raw ?? '').trim();
  if (text === '') return false;
  try {
    const value = JSON.parse(text);
    if (Array.isArray(value)) {
      return value.some((item) => item && typeof item === 'object' && Object.keys(item).length > 0);
    }
    return value !== null && typeof value === 'object' && Object.keys(value).length > 0;
  } catch {
    return /provenance|url/.test(text);
  }
}

/**
 * Wait for both the public version and its attestation. A false result never
 * means "roll back": the tag is already public and CI may still be running.
 */
async function waitForNpm(name, version, { attempts = 40, delayMs = 15000 } = {}) {
  const spec = `${name}@${version}`;
  let announcedAttestationWait = false;
  console.log(
    `${C.dim}  等待 ${spec} 与 provenance（Ctrl-C 可随时退出，不影响已推的 tag）${C.reset}`,
  );
  for (let attempt = 0; attempt < attempts; attempt++) {
    const probe = spawnSync(npm, ['view', spec, 'version', '--prefer-online'], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    if (probe.error) {
      console.error(`\n${C.red}无法执行 npm view：${probe.error.message}${C.reset}`);
      return false;
    }
    if (probe.status === 0 && (probe.stdout ?? '').trim() === version) {
      const attestation = spawnSync(
        npm,
        ['view', spec, 'dist.attestations', '--json', '--prefer-online'],
        { cwd: ROOT, encoding: 'utf8' },
      );
      if (attestation.status === 0 && hasAttestation(attestation.stdout)) {
        console.log(`\n${C.green}✅ ${spec} 已发布，provenance 已附${C.reset}`);
        return true;
      }
      if (!announcedAttestationWait) {
        console.log(`\n${C.dim}  版本已可见，等待 provenance attestation…${C.reset}`);
        announcedAttestationWait = true;
      }
    }
    process.stdout.write('.');
    if (attempt < attempts - 1) await sleep(delayMs);
  }
  console.log('');
  return false;
}

function tagExists(tag) {
  return (
    run(git, ['rev-parse', '-q', '--verify', `refs/tags/${tag}`], {
      stdio: 'pipe',
      allowFailure: true,
    }).status === 0
  );
}

const branch = run(git, ['branch', '--show-current'], { stdio: 'pipe', allowFailure: true })
  .stdout.toString()
  .trim();
const originHead = run(git, ['symbolic-ref', '--short', 'refs/remotes/origin/HEAD'], {
  stdio: 'pipe',
  allowFailure: true,
})
  .stdout.toString()
  .trim();
const defaultBranch = originHead.startsWith('origin/') ? originHead.slice(7) : 'master';

if (dryRun) {
  const targetBranch = branch || '<detached HEAD>';
  console.log(`\n${C.dim}--dry-run -- nothing changed. Would run:${C.reset}`);
  console.log(`  0. release branch: ${targetBranch} (required: ${defaultBranch})`);
  console.log(
    `  1. push preflight: git push --dry-run origin ${targetBranch}` +
      (prepareOnly ? `（--prepare-only：跳过网络预检）` : ''),
  );
  console.log(`  2. node scripts/verify-docs.mjs + pnpm pack --dry-run`);
  console.log(`  3. bump package.json + ${SKILL_PATHS.length} × SKILL.md metadata.version + CHANGELOG.md → ${next}`);
  console.log(
    `  4. git commit -m "chore: release v${next}" + tag-current` +
      (tagExists(`v${next}`) ? `（tag 已存在，实际执行会中止）` : `（git tag v${next}）`),
  );
  if (prepareOnly) {
    console.log(`  5. --prepare-only：停在 push 之前，不发布、不建 Release`);
  } else {
    console.log(`  5. git push origin ${targetBranch} refs/tags/v${next} ← 触发 GitHub Actions`);
    console.log(`  6. CI: verify → 校验 tag==package.json → npm publish <tgz> --provenance --access public`);
    if (noWait) {
      console.log(`  7. --no-wait：不轮询 npm，也不自动建 GitHub Release`);
    } else {
      console.log(`  7. 轮询 npm 确认 ${pkg.name}@${next} 与 provenance`);
      console.log(
        `  8. GitHub Release v${next}` +
          (process.env.GITHUB_TOKEN
            ? `（scripts/github-release.mjs，notes 取自 CHANGELOG.md）`
            : `（未设置 GITHUB_TOKEN → 跳过；稍后可 pnpm gh-release v${next} 补建）`),
      );
    }
  }
  process.exit(0);
}

// Publishing is irreversible: a version number can never be reused. Refuse to
// publish from a checkout that cannot be the canonical one — the remote must
// exist and agree with package.json repository.url — so accidentally running
// this in a throwaway clone or a copy cannot burn a version on the registry.
// `--force-publish` overrides for mirrors and forks.
if (!forcePublish) {
  const remote = run(git, ['remote', 'get-url', 'origin'], { stdio: 'pipe', allowFailure: true });
  const remoteUrl = remote.stdout.toString().trim();
  const remoteRepo = remoteUrl
    .match(/(?:github\.com[/:])([^/]+\/[^/\s]+?)(?:\.git)?$/)?.[1]
    ?.toLowerCase();
  if (remote.status !== 0 || remoteRepo === undefined) {
    console.error(
      `${C.red}Refusing to publish: no usable \`origin\` remote in ${ROOT}.${C.reset}` +
        `\n  A release must run in the canonical checkout of ${ghRepo}.` +
        `\n  Pass --force-publish only if you really mean to publish from here.`,
    );
    process.exit(1);
  }
  if (remoteRepo !== ghRepo.toLowerCase()) {
    console.error(
      `${C.red}Refusing to publish: origin is ${remoteRepo} but package.json says ${ghRepo}.${C.reset}` +
        `\n  Pass --force-publish only if you really mean to publish from here.`,
    );
    process.exit(1);
  }
}

// Who may run this is a rule, not a lock (see AGENTS.md): releases and pushes
// are human-only, and the agent side of that is enforced by the document every
// agent reads first. The terminal check and the confirmation prompt that used
// to live here were removed on the owner's instruction — the per-release
// friction cost more than the mistake it guarded against.

// The workflow publishes default-branch tags only. Fail before mutating files
// when this checkout cannot produce a release the workflow would accept.
if (!branch) {
  console.error(`${C.red}Refusing to release from a detached HEAD.${C.reset}`);
  process.exit(1);
}
if (branch !== defaultBranch) {
  console.error(
    `${C.red}Releases must be cut on the default branch ${defaultBranch}; current branch is ${branch}.${C.reset}`,
  );
  process.exit(1);
}
if (tagExists(`v${next}`)) {
  console.error(
    `${C.red}Tag v${next} already exists locally — refusing to replace it.${C.reset}` +
      `\n  Choose another bump, or inspect the existing tag before continuing.`,
  );
  process.exit(1);
}

// The tag push is the only local write to public state. Check everything that
// can be checked before creating the release commit: remote tag collision,
// registry version collision, credentials and branch fast-forward.
if (!prepareOnly) {
  const remoteTag = run(
    git,
    ['ls-remote', '--exit-code', '--tags', 'origin', `refs/tags/v${next}`],
    { stdio: 'pipe', allowFailure: true },
  );
  if (remoteTag.status === 0) {
    console.error(`${C.red}Tag v${next} already exists on origin.${C.reset}`);
    process.exit(1);
  }
  if (remoteTag.status !== 2) {
    console.error(
      `${C.red}Could not check origin for tag v${next}; nothing was changed.${C.reset}` +
        `\n${`${remoteTag.stdout}${remoteTag.stderr}`.trim()}`,
    );
    process.exit(remoteTag.status ?? 1);
  }

  const registry = spawnSync(npm, ['view', `${pkg.name}@${next}`, 'version'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  if (registry.error) {
    console.error(`${C.red}Could not execute npm view: ${registry.error.message}${C.reset}`);
    process.exit(1);
  }
  if (registry.status === 0) {
    console.error(
      `${C.red}${pkg.name}@${next} already exists on npm — choose another version.${C.reset}`,
    );
    process.exit(1);
  }
  const registryDetail = `${registry.stdout ?? ''}${registry.stderr ?? ''}`;
  if (!/E404|No match found|version not found/i.test(registryDetail)) {
    console.error(
      `${C.red}Could not confirm that ${pkg.name}@${next} is unpublished; nothing was changed.${C.reset}` +
        `\n${registryDetail.trim()}`,
    );
    process.exit(registry.status ?? 1);
  }

  const dry = run(git, ['push', '--dry-run', 'origin', branch], {
    stdio: 'pipe',
    allowFailure: true,
  });
  if (dry.status !== 0) {
    console.error(
      `${C.red}Refusing to release: \`git push origin ${branch}\` would fail.${C.reset}` +
        `\n  Resolve that first (upstream moved on, credentials, protected branch).` +
        `\n  Nothing has been bumped or tagged.` +
        `\n${`${dry.stdout}${dry.stderr}`.trim().split('\n').join('\n  ')}`,
    );
    process.exit(1);
  }
  console.log(`${C.dim}   push preflight: origin/${branch} reachable, fast-forward${C.reset}`);
}

// Dirty-tree warning (non-blocking; the release commit stages its own files).
const dirty = run(git, ['status', '--porcelain'], { stdio: 'pipe' }).stdout.toString().trim();
if (dirty) {
  console.warn(
    `${C.yellow}Warning: uncommitted changes present:\n${dirty
      .split('\n')
      .map((l) => `  ${l}`)
      .join('\n')}${C.reset}`,
  );
}

// 1. Gate — abort before anything is mutated if the bundle is inconsistent.
step('verify docs bundle');
run(process.execPath, [join(ROOT, 'scripts', 'verify-docs.mjs')]);

step('inspect publish tarball');
// `pnpm pack --json` prints one object ({ name, version, files }); npm prints an
// array of them. Accept either shape so a stray npm/pnpm switch cannot silently
// skip the check.
const pack = run(pnpm, ['pack', '--dry-run', '--json'], { allowFailure: true, stdio: 'pipe' });
let packList;
try {
  const parsed = JSON.parse(pack.stdout.toString());
  packList = (Array.isArray(parsed) ? parsed[0] : parsed)?.files?.map((f) => f.path);
} catch {
  packList = undefined; // a non-JSON diagnostic was printed instead
}
if (pack.status !== 0 || packList === undefined) {
  // pnpm may be unavailable or its store unwritable; verify-docs already checked
  // that "files" covers the bundle, so this is a warning rather than a gate.
  console.warn(`${C.yellow}pnpm pack --dry-run 无法执行，跳过 tarball 检查${C.reset}`);
} else {
  for (const required of [...SKILL_PATHS, 'bin/babylite.mjs']) {
    if (!packList.includes(required)) {
      console.error(`${C.red}Tarball would not ship ${required} (check package.json "files")${C.reset}`);
      process.exit(1);
    }
  }
  console.log(`${C.dim}   tarball: ${packList.length} files${C.reset}`);
}

// 2. Bump package.json and every SKILL.md metadata.version (kept equal by
//    contract), and prepend the CHANGELOG section for this release.
step(`bump version → ${next}`);
pkg.version = next;
writeFileSync(PKG_PATH, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');

const versionLine = /^(\s*version:[ \t]*)"[^"]*"/m;
for (const skillRel of SKILL_PATHS) {
  const skillPath = join(ROOT, skillRel);
  const skill = readFileSync(skillPath, 'utf8');
  if (!versionLine.test(skill)) {
    console.error(`${C.red}${skillRel} has no quoted metadata.version line to bump.${C.reset}`);
    process.exit(1);
  }
  writeFileSync(skillPath, skill.replace(versionLine, `$1"${next}"`), 'utf8');
}

// The changelog section covers the same commit range GitHub summarises for the
// Release: everything since the previous tag. It is written before the release
// commit exists, so that commit cannot list itself.
const changelogPath = join(ROOT, 'CHANGELOG.md');
if (!existsSync(changelogPath)) {
  console.error(`${C.red}CHANGELOG.md is missing (each release prepends a section).${C.reset}`);
  process.exit(1);
}
let changelog = readFileSync(changelogPath, 'utf8');
if (changelog.includes(`## [${next}]`)) {
  console.warn(`${C.yellow}CHANGELOG.md already has a section for ${next} — left as is.${C.reset}`);
} else {
  const headingAt = changelog.search(/^## /m);
  if (headingAt === -1) {
    console.error(`${C.red}CHANGELOG.md has no \`## [x.y.z]\` section to prepend to.${C.reset}`);
    process.exit(1);
  }
  const previous = run(git, ['describe', '--tags', '--abbrev=0'], {
    stdio: 'pipe',
    allowFailure: true,
  });
  const range = previous.status === 0 ? `${previous.stdout.toString().trim()}..HEAD` : 'HEAD';
  const subjects = run(git, ['log', '--no-merges', '--pretty=format:%s', range], { stdio: 'pipe' })
    .stdout.toString()
    .trim()
    .split('\n')
    .filter(Boolean);
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`;
  const bullets =
    subjects.length > 0
      ? subjects.map((s) => `- ${s}`).join('\n')
      : '- (no commits since the previous tag)';
  const entry = `## [${next}] - ${today}\n\n${bullets}\n`;
  changelog = `${changelog.slice(0, headingAt)}${entry}\n${changelog.slice(headingAt)}`;
  writeFileSync(changelogPath, changelog, 'utf8');
}

// 3. Commit, then tag the release commit via tag-current.mjs.
step(`git commit + tag v${next}`);
run(git, ['add', 'package.json', ...SKILL_PATHS, 'CHANGELOG.md']);
run(git, ['commit', '-m', `chore: release v${next}`]);
run(process.execPath, [join(ROOT, 'scripts', 'tag-current.mjs')]);

// 4. --prepare-only is the safe local checkpoint: commit + tag, no push.
if (prepareOnly) {
  step('prepare-only：停在 push 之前');
  console.log(
    `${C.yellow}未推送——npm 上还不会出现 v${next}。确认后执行：${C.reset}` +
      `\n  git push origin ${branch} refs/tags/v${next}` +
      `\n${C.dim}推 tag 会触发 GitHub Actions 的 publish 工作流（OIDC，无 token）。${C.reset}`,
  );
  process.exit(0);
}

// 5. Push the release commit and exactly one tag. This triggers CI; a failed
//    push means no registry write was requested and must remain a hard error.
step(`git push（${branch} + tag v${next}）→ 触发 CI 发布`);
const push = run(git, ['push', 'origin', branch, `refs/tags/v${next}`], {
  allowFailure: true,
});
if (push.status !== 0) {
  console.error(
    `${C.red}git push 失败——tag v${next} 未推送，CI 不会发布。${C.reset}` +
      `\n  本地 commit + tag 已就绪；修好远端问题后重试：` +
      `\n  git push origin ${branch} refs/tags/v${next}` +
      `\n  决定不发这一版：git tag -d v${next} && git reset --hard HEAD~1`,
  );
  process.exit(push.status ?? 1);
}
const actionsUrl = `https://github.com/${ghRepo}/actions/workflows/publish.yml`;
console.log(`${C.green}✅ 已推送 tag v${next}${C.reset}\n${C.dim}工作流：${actionsUrl}${C.reset}`);

// 6. Do not claim a successful npm release until both public reads succeed.
//    A timeout leaves the remote tag alone and returns non-zero; rerunning the
//    bump command would create the *next* version, so it is not the recovery.
if (!noWait) {
  step(`等待 npm 确认 v${next}`);
  const confirmed = await waitForNpm(pkg.name, next);
  if (!confirmed) {
    console.error(
      `${C.red}tag 已推送，但 npm 版本或 provenance 尚未确认。${C.reset}` +
        `\n  查看工作流：${actionsUrl}` +
        `\n  不要重跑 pnpm release（它会递增下一版），也不要删除远端 tag。` +
        `\n  修复后从 tag v${next} 重跑 publish 工作流；确认成功后再执行：` +
        `\n  pnpm gh-release v${next}`,
    );
    process.exit(1);
  }
}

// 7. The GitHub Release is independent of npm authentication. By default it
//    is created only after npm is confirmed; --no-wait leaves it for later.
if (noWait) {
  console.log(
    `${C.yellow}--no-wait：未等待 npm，也未自动创建 GitHub Release。${C.reset}` +
      `\n  CI 绿色后补建：pnpm gh-release v${next}`,
  );
} else if (!process.env.GITHUB_TOKEN) {
  console.warn(
    `${C.yellow}未设置 GITHUB_TOKEN — 跳过 GitHub Release 创建。` +
      `npm registry 已发布 v${next}，稍后可补建：pnpm gh-release v${next}${C.reset}`,
  );
} else {
  step('GitHub Release');
  const rel = run(
    process.execPath,
    [join(ROOT, 'scripts', 'github-release.mjs'), `v${next}`],
    { allowFailure: true },
  );
  if (rel.status !== 0) {
    console.warn(
      `${C.yellow}GitHub Release v${next} 未创建成功（npm registry 已发布该版本），` +
        `可重试：pnpm gh-release v${next}${C.reset}`,
    );
  }
}

console.log(
  noWait
    ? `\n${C.green}${C.bold}✅ 已推送 v${current} → v${next} 的 release tag；npm 结果未等待确认${C.reset}` +
        `\n${C.dim}工作流：${actionsUrl}${C.reset}`
    : `\n${C.green}${C.bold}✅ Published v${current} → v${next} via GitHub Actions${C.reset}` +
        `\n${C.dim}Tag: v${next} · npm registry + provenance 已确认${C.reset}` +
        `\nskills.sh（无需注册/提交）：确认 https://github.com/${ghRepo} 为公开仓库后，` +
        `用户即可 npx skills add ${ghRepo}${C.reset}`,
);
