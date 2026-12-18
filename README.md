# babylite — agent skills for game development & MoonBit

[![skills.sh](https://skills.sh/b/andares/babylite)](https://skills.sh/andares/babylite)
[![npm](https://img.shields.io/npm/v/@andares/babylite.svg)](https://www.npmjs.com/package/@andares/babylite)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**English** · [中文](README.zh-CN.md)

A small collection of **agent skills** for people building games and MoonBit projects. Each skill is a directory
with a `SKILL.md` entry point plus a `references/` pack that an agent can read offline, grep, and follow hop by hop.

| Skill | Answers | Ships |
| --- | --- | --- |
| [`babylite`](skills/babylite/SKILL.md) | "Which `@babylonjs/lite` API produces this effect, and what are the traps?" | snapshot of all 61 official Babylon Lite doc pages + a 13-topic effect index |
| [`gamedev-cheatsheet`](skills/gamedev-cheatsheet/SKILL.md) | "How is this game mechanic built, what numbers should it use, why does it feel wrong?" | 40 distilled concept notes (3D, game feel, systems, performance) + Unity/Godot C# mappings + 3 checklists |
| [`moonbit`](skills/moonbit/SKILL.md) | "How do I write, test, debug, or automate MoonBit 1.0 RC code — and which moon command / manifest field / core API applies?" | 13 distilled topics (language, traits, stdlib, errors, testing, FFI, async, `.mbtx` automation, code-mode parsing, diagnostics, prove) calibrated against moon 0.1.20261207 / moonc v1.0.0-rc2 |

```bash
npx @andares/babylite install        # all skills → ~/.agents/skills/<name>
npx @andares/babylite list           # what this collection ships
```

## Why these exist

**`babylite`** — `@babylonjs/lite` is the WebGPU-native renderer of Babylon.js, and its API is **factory functions
+ plain data entities** (`createEngine` / `createSceneContext` / `addToScene` / `registerScene` / `startEngine`) —
nothing like the class-style API of `@babylonjs/core` (`new Scene(engine)` / `new PBRMaterial()`). A model's memory
of full Babylon.js is an **active liability** here: the class-style code it produces does not exist in Lite. The
skill ships the official docs offline plus an effect index, and corrects the class-style reflex along the way.

**`gamedev-cheatsheet`** — game-feel and performance questions are answered with numbers, not adjectives:
coyote time is 0.10–0.15 s, hit stop is 50–100 ms, a frame is 16.67 ms, LOD switches with a 10% hysteresis band.
The concept atlas at <https://gamedev-cheatsheet.com/> collects 39 such concepts with interactive demos; this
skill distils them into per-concept notes (**its own wording — the upstream text is not redistributed**, see
[Copyright](#copyright-and-provenance)) with engine-neutral pseudocode, default values, pitfalls and self-checks.

**`moonbit`** — MoonBit 1.0 RC shipped on 2026-11-26 (1.0 final planned for 2027-02-18), and model memory of
MoonBit is often 0.x: legacy `moon.mod.json` / `moon.pkg.json` manifests are rejected by RC2, `try?` / `fn!()` /
`fn()?` are removed, `#derive(Show)` is deprecated for debugging, and a trait `impl` no longer becomes a callable
method without `extend`. This skill distils the RC2 language, toolchain, manifests, core library, async/FFI,
testing and diagnostics into offline notes, with a dedicated path for agent automation in `.mbtx` scripts and
code-mode parsing (JSON patterns, `lexscan`, bitstring patterns). Exact APIs stay with the local toolchain
(`moon ide doc` + `pkg.generated.mbti`), not a stale signature table.

## Contents

```text
skills/
├── babylite/
│   ├── SKILL.md                 # entry: retrieval protocol + high-frequency trap table
│   └── references/
│       ├── INDEX.md             # hop 1: effect keywords (EN/ZH) → API surface + topic + upstream URL
│       ├── README.md            # quick-reference rules, provenance
│       ├── topics/              # hop 2: 13 topics (API tables + minimal examples)
│       └── raw-doc/             # hop 3: full markdown snapshot of 61 official pages (greppable)
├── gamedev-cheatsheet/
│   ├── SKILL.md                 # entry: retrieval protocol + trap table + numbers-first rules
│   ├── scripts/
│   │   └── fetch-gamedev.mjs    # fetch a personal upstream snapshot (git-ignored output)
│   └── references/
│       ├── INDEX.md             # hop 1: symptom/trigger words → concept file + key numbers
│       ├── README.md            # provenance, distillation policy, how to refresh
│       ├── concepts/            # hop 2: 40 one-file notes (defaults, skeleton, pitfalls, self-check)
│       ├── engines/             # hop 3: Unity / Godot C# equivalents + comparison table
│       └── checklists/          # hop 3: frame budget, game-feel tuning, performance review
└── moonbit/
    ├── SKILL.md                 # entry: retrieval protocol + trap table + MoonBit 1.0 RC baseline
    └── references/
        ├── INDEX.md             # hop 1: task/symptom triggers → topic + key command/fact
        ├── README.md            # provenance, RC2 baseline, what was verified, how to refresh
        └── topics/              # hop 2: 13 distilled topics (rules, examples, traps, source URLs)
bin/babylite.mjs                 # installer CLI (copies skills into an agent's skill directory)
scripts/                         # verify / release / GitHub Release
```

Layer division: **`INDEX.md` answers "which concept or API"**, **`topics/` and `concepts/` answer "how do I write
it"**, **`raw-doc/` or `checklists/` (where shipped) answer "what are the edge cases and the full option lists"**.
For `moonbit`, hop 3 is the local toolchain instead of a snapshot: `moon ide doc`, `moon explain` and the
project's `pkg.generated.mbti`.

## Install

A skill is just a directory (`SKILL.md` + `references/`). Installing once into the shared skill directory is
enough — no per-agent installs, no `-a` flag.

### Recommended: the shared directory

```bash
npx @andares/babylite install            # all skills → ~/.agents/skills/<name>
npx @andares/babylite install babylite   # just one skill
npx @andares/babylite install --project  # → ./.agents/skills/<name> (this project only)
```

> ⚠️ **Do not run `npx @andares/babylite …` from inside this repository**: the package name matches the local
> project, so npm resolves it to *this* package instead of downloading from the registry, then looks for
> `./node_modules/.bin/babylite`, which does not exist, and fails with `sh: 1: babylite: not found`
> (`npx --package …` behaves the same). Run it from any other directory; if you are inside this repo, call
> `node bin/babylite.mjs install` directly. That failure is npm's behaviour, not this package's.

`.agents/skills/` is the shared directory the ecosystem is converging on, so one install is discovered by:

- **Global** `~/.agents/skills/`: Pi, DSH, Zed, Cline, Dexter, Loaf, Warp and others
- **Project-level** `.agents/skills/` reaches further: Codex, Cursor, GitHub Copilot, Gemini CLI, OpenCode, Kilo
  Code and more
- Pi additionally accepts `~/.pi/agent/skills/`; DSH additionally accepts `~/.dsh/skills/` — normally unnecessary

The installer only writes `SKILL.md` + `references/` into the target directory: **it executes nothing from the
package and touches no network.** An existing install of the same skill is updated in place; a directory it did not
create is refused unless you pass `--force`. A **symlinked target is always refused**, on purpose: a link is not
an installation, and copying through it would rewrite — or delete — the directory it points at (typically a git
checkout, which would end up as a half-broken working tree).

### Via the `skills` CLI

This repository is a **multi-skill** collection: every skill lives at `skills/<name>/SKILL.md`, and the repo root
deliberately has **no** `SKILL.md` (a root skill shadows every nested one — verified against `skills@1.7.6`, which
then reports "Found 1 skill"). So the CLI lists all three and asks, or takes `--skill`:

```bash
npx skills add andares/babylite --list                 # see all skills
npx skills add andares/babylite --skill babylite       # one of them
npx skills add andares/babylite --all                  # all, every detected agent, no prompts
npx skills update -g                                   # update later
npx skills remove -g babylite                          # uninstall one
```

The CLI **auto-detects** which agents you have and lays down symlinks in their own directories (Claude Code
included) — one canonical copy plus links, not duplicate copies (`--copy` really copies).

> ⚠️ Do not use `-g -a universal`: that CLI maps `universal`'s **global** path to `~/.config/agents/skills/`,
> which is **not** on the shared convention and is read by neither Pi nor DSH. (Its project-level path
> `.agents/skills/` is the correct one.)

### Manual install / pinning a version

```bash
npx @andares/babylite install babylite --to /tmp/skills-test   # exact destination
npx @andares/babylite@2.0.0 install                            # pin via the package version
```

## Usage

Once installed, the agent loads the matching skill automatically and follows its retrieval protocol. To inspect
the content by hand:

```bash
# babylite: find an API from an effect (English or Chinese keywords)
grep -n "thin instance\|大规模实例" skills/babylite/references/INDEX.md

# gamedev-cheatsheet: find a concept from a symptom
grep -n "跳跃\|jump\|buffer" skills/gamedev-cheatsheet/references/INDEX.md
sed -n '1,40p' skills/gamedev-cheatsheet/references/concepts/coyote-time.md

# moonbit: find a topic from a task or a diagnostic
grep -n "自动化\|snapshot\|E4015" skills/moonbit/references/INDEX.md
sed -n '1,40p' skills/moonbit/references/topics/04-types-traits.md

# gamedev-cheatsheet: optional personal snapshot of the upstream pages (git-ignored)
node skills/gamedev-cheatsheet/scripts/fetch-gamedev.mjs
grep -rn "coyote" skills/gamedev-cheatsheet/references/raw-doc/
```

Inside a project that consumes `babylite`, **the most authoritative signature source is that project's
`node_modules/@babylonjs/lite/**.d.ts`**, which matches the installed version exactly. That skill aims to be
"offline and fast", not "authoritative": precedence is `node_modules` source > `raw-doc` snapshot >
`topics`/`INDEX` > model memory. For `moonbit`, the authoritative signature source is the configured toolchain
(`moon version --all`, `moon ide doc`) plus the project's `pkg.generated.mbti`; the skill is the offline map.

## Snapshot freshness

| Skill | Based on | Captured | Where the upstream lives |
| --- | --- | --- | --- |
| `babylite` | every page in the left-hand menu of <https://doc.babylonjs.com/lite/> — 61 pages + `_nav-index.md` | 2026-08-29 | each `raw-doc` file keeps `title` / `source` / `section` |
| `gamedev-cheatsheet` | 39 concept pages of <https://gamedev-cheatsheet.com/> | 2026-12-18 | each note links its source page; verbatim text is not shipped |
| `moonbit` | MoonBit 1.0 RC2 docs <https://docs.moonbitlang.com/en/latest/> + the 1.0 RC blog, checked against `moon 0.1.20261207` / `moonc v1.0.0-rc2` | 2026-12-18 | each topic lists its source URLs; notes are our own distillation, upstream text is not redistributed |

**Upstream moves faster than these snapshots.** When an API or a number is not found locally, or is suspected to
have changed, read the upstream site — on conflict the upstream wins. `babylite`'s protocol lists exactly when to
leave the snapshot (not found locally; the project's installed version is newer; "is this supported now?"; the
user asks for the latest docs).

## Copyright and provenance

- **`babylite`**: documentation text belongs to the Babylon.js project (public docs ship with Babylon.js under
  Apache-2.0). The snapshot keeps the original URL in every file header.
- **`gamedev-cheatsheet`**: the concept list, default values and interactive demos come from **Game Dev Cheat
  Sheet** by **Nicolas Zullo** (<https://gamedev-cheatsheet.com/>, [@NicolasZu](https://x.com/NicolasZu)), which
  carries **no reuse license**. This repository therefore does **not** redistribute that text: the notes are our
  own distillation (facts and numbers are not copyrightable; the expression is ours), and every concept links its
  source page. The skill ships `skills/gamedev-cheatsheet/scripts/fetch-gamedev.mjs`, which fetches a
  **personal, git-ignored** copy for offline reading (an installed skill can run its own copy); that copy is
  excluded from the npm package. If the author grants a license, a verbatim snapshot can be shipped later.
- **`moonbit`**: facts are distilled from the official MoonBit docs (<https://docs.moonbitlang.com/en/latest/>,
source repository <https://github.com/moonbitlang/moonbit-docs>) and the 1.0 RC blog. In `moonbit-docs`, prose
added on or after 2024-07-04 is **CC BY-SA 4.0**, code examples are **Apache-2.0**, and earlier prose is
all-rights-reserved; this repository therefore does **not** redistribute that text — the notes are our own
wording, and every topic links its sources. Examples were checked against the local 1.0 RC2 toolchain (except
`moon prove`, which needs Why3/Z3, and FFI ABI tables reproduced from the docs).
- The curated content of this repository is released under [MIT](LICENSE).

## Development & release (maintainers)

This repository uses **pnpm only** for its own development workflow (`packageManager` is pinned, lockfile is
`pnpm-lock.yaml`); the package is still published to the npm registry. User-facing install commands above are
unaffected by that.

### Normal release: `pnpm release` → tag → GitHub Actions → npm

Normal releases use [`.github/workflows/publish.yml`](.github/workflows/publish.yml) and npm trusted publishing:
no npm token, no publish-time 2FA, and automatic provenance attestations. The tag convention is **`vX.Y.Z`** for
`@andares/babylite@X.Y.Z`. On the default branch, the repository owner runs exactly one command:

```bash
pnpm release patch               # 2.0.1 → 2.0.2; minor and major work the same way
```

The script performs the push preflight and verification, bumps `package.json` and **every**
`skills/<name>/SKILL.md` `metadata.version`, prepends `CHANGELOG.md`, creates the release commit and tag, and pushes
the branch plus exactly that tag. The tag starts CI, which installs with the frozen lockfile, verifies the bundle,
checks the tag/version/default branch and tarball, then runs `npm publish <tarball> --provenance --access public`.
By default the script waits up to ten minutes for both npm and provenance, then creates the GitHub Release.

```bash
pnpm release patch --dry-run     # print the plan without changing anything
pnpm release patch --prepare-only  # local commit + tag only; print the push command
pnpm release patch --no-wait     # push and return; no npm polling or automatic Release
```

`--no-push` is rejected on purpose: its former local-publish behavior bypassed OIDC. After `--no-wait`, or after a
missing/failed Release call, run `pnpm gh-release vX.Y.Z` once CI is green. Creating Releases still uses
`GITHUB_TOKEN` (fine-grained: `Contents: Read and write`; classic: `repo`), independently of npm authentication.

**One-time npm setup** (repository owner; npm ≥ 11.15 with passkey/security-key 2FA):

```bash
npm trust github @andares/babylite --repo andares/babylite --file publish.yml --env npm --allow-publish
```

`--file` is `.github/workflows/publish.yml` and `--env` must equal the workflow's `environment: npm`. The trust
configuration expires if no publish succeeds within two days of being created, so configure it shortly before the
first CI release. If it expires, delete and recreate it on npmjs.com.

### Other maintainer commands

```bash
pnpm install                     # no dependencies; keeps the lockfile in sync
pnpm verify                      # link / path / version checks across every skill
pnpm fetch-gamedev               # refresh the personal snapshot (git-ignored)
pnpm gh-release v2.0.1           # backfill the GitHub Release for an already-pushed tag
pnpm tag-current                 # tag the current version locally (skipped if the tag exists)
```

GitHub Release notes come from the corresponding `CHANGELOG.md` section. `pnpm gh-release` is idempotent; use
`--update` to replace existing notes from the changelog.

> ⛔ Pushing and publishing are reserved for the repository owner. Agents may run `pnpm verify`, `pack --dry-run`,
> `pnpm release <bump> --dry-run`, and `pnpm release <bump> --prepare-only` (local commit/tag only) — nothing that
> changes public state. Details and rollback live in `AGENTS.md`.
