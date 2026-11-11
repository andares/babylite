# babylite — agent skills for game development

[![skills.sh](https://skills.sh/b/andares/babylite)](https://skills.sh/andares/babylite)
[![npm](https://img.shields.io/npm/v/@andares/babylite.svg)](https://www.npmjs.com/package/@andares/babylite)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**English** · [中文](README.zh-CN.md)

A small collection of **agent skills** for people building games. Each skill is a directory with a `SKILL.md`
entry point plus a `references/` pack that an agent can read offline, grep, and follow hop by hop.

| Skill | Answers | Ships |
| --- | --- | --- |
| [`babylite`](skills/babylite/SKILL.md) | "Which `@babylonjs/lite` API produces this effect, and what are the traps?" | snapshot of all 61 official Babylon Lite doc pages + a 13-topic effect index |
| [`gamedev-cheatsheet`](skills/gamedev-cheatsheet/SKILL.md) | "How is this game mechanic built, what numbers should it use, why does it feel wrong?" | 34 distilled concept notes (3D, game feel, systems, performance) + Unity/Godot C# mappings + 3 checklists |

```bash
npx @andares/babylite install        # both skills → ~/.agents/skills/<name>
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
The concept atlas at <https://gamedev-cheatsheet.com/> collects 34 such concepts with interactive demos; this
skill distils them into per-concept notes (**its own wording — the upstream text is not redistributed**, see
[Copyright](#copyright-and-provenance)) with engine-neutral pseudocode, default values, pitfalls and self-checks.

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
└── gamedev-cheatsheet/
    ├── SKILL.md                 # entry: retrieval protocol + trap table + numbers-first rules
    ├── scripts/
    │   └── fetch-gamedev.mjs    # fetch a personal upstream snapshot (git-ignored output)
    └── references/
        ├── INDEX.md             # hop 1: symptom/trigger words → concept file + key numbers
        ├── README.md            # provenance, distillation policy, how to refresh
        ├── concepts/            # hop 2: 34 one-file notes (defaults, skeleton, pitfalls, self-check)
        ├── engines/             # hop 3: Unity / Godot C# equivalents + comparison table
        └── checklists/          # hop 3: frame budget, game-feel tuning, performance review
bin/babylite.mjs                 # installer CLI (copies skills into an agent's skill directory)
scripts/                         # verify / release / GitHub Release
```

Layer division: **`INDEX.md` answers "which concept or API"**, **`topics/` and `concepts/` answer "how do I write
it"**, **`raw-doc/` and `checklists/` answer "what are the edge cases and the full option lists"**.

## Install

A skill is just a directory (`SKILL.md` + `references/`). Installing once into the shared skill directory is
enough — no per-agent installs, no `-a` flag.

### Recommended: the shared directory

```bash
npx @andares/babylite install            # both skills → ~/.agents/skills/<name>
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
then reports "Found 1 skill"). So the CLI lists both and asks, or takes `--skill`:

```bash
npx skills add andares/babylite --list                 # see both skills
npx skills add andares/babylite --skill babylite       # one of them
npx skills add andares/babylite --all                  # both, every detected agent, no prompts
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
sed -n '1,40p' skills/gamedev-cheatsheet/references/concepts/10-coyote-time.md

# gamedev-cheatsheet: optional personal snapshot of the upstream pages (git-ignored)
node skills/gamedev-cheatsheet/scripts/fetch-gamedev.mjs
grep -rn "coyote" skills/gamedev-cheatsheet/references/raw-doc/
```

Inside a project that consumes `babylite`, **the most authoritative signature source is that project's
`node_modules/@babylonjs/lite/**.d.ts`**, which matches the installed version exactly. That skill aims to be
"offline and fast", not "authoritative": precedence is `node_modules` source > `raw-doc` snapshot >
`topics`/`INDEX` > model memory.

## Snapshot freshness

| Skill | Based on | Captured | Where the upstream lives |
| --- | --- | --- | --- |
| `babylite` | every page in the left-hand menu of <https://doc.babylonjs.com/lite/> — 61 pages + `_nav-index.md` | 2026-08-29 | each `raw-doc` file keeps `title` / `source` / `section` |
| `gamedev-cheatsheet` | 34 concept pages of <https://gamedev-cheatsheet.com/> | 2026-11-03 | each note links its source page; verbatim text is not shipped |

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
- The curated content of this repository is released under [MIT](LICENSE).

## Development & release (maintainers)

This repository uses **pnpm only** for its own development workflow (`packageManager` is pinned, lockfile is
`pnpm-lock.yaml`); the package is still published to the npm registry. User-facing install commands above are
unaffected by that.

### Normal release: tag → GitHub Actions → npm

Normal releases use [`.github/workflows/publish.yml`](.github/workflows/publish.yml) and npm trusted publishing:
no npm token, no publish-time 2FA, and automatic provenance attestations. The tag convention is **`vX.Y.Z`** for
`@andares/babylite@X.Y.Z`.

1. On the default branch, set the same `X.Y.Z` in `package.json` and every `skills/<name>/SKILL.md`
   `metadata.version`, prepend the `CHANGELOG.md` section, and commit the release.
2. Run `pnpm verify`, then `pnpm tag-current` to create `vX.Y.Z` from `package.json`.
3. The repository owner pushes the release commit and tag; that tag starts the workflow:

   ```bash
   git push origin master --tags
   ```

   The workflow installs with the frozen lockfile, verifies the bundle, rejects a tag/version mismatch or a tag
   outside the default branch, checks the tarball, and runs `npm publish <tarball> --provenance --access public`.
4. After the workflow is green, create or repair the GitHub Release with `pnpm gh-release vX.Y.Z` (this still uses
   `GITHUB_TOKEN`; it is separate from npm authentication).

**One-time npm setup** (repository owner; npm ≥ 11.15 with passkey/security-key 2FA):

```bash
npm trust github @andares/babylite --repo andares/babylite --file publish.yml --env npm --allow-publish
```

`--file` is `.github/workflows/publish.yml` and `--env` must equal the workflow's `environment: npm`. The trust
configuration expires if no publish succeeds within two days of being created, so configure it shortly before the
first CI release. If it expires, delete and recreate it on npmjs.com.

### Existing local release helper (unchanged)

The pre-existing `pnpm release` flow below is intentionally unchanged for compatibility. It publishes locally with
the caller's npm credentials and is **not** the normal CI release path above.

```bash
pnpm install                     # no dependencies; keeps the lockfile in sync
pnpm verify                      # link / path / version checks across every skill
pnpm release patch               # bump all skills + package, publish, tag, push, Release
pnpm release patch --dry-run     # print the plan only
pnpm fetch-gamedev               # refresh the personal snapshot (git-ignored)
pnpm gh-release v1.0.1           # backfill the GitHub Release for an already-pushed tag
pnpm tag-current                 # tag the current version locally (skipped if the tag exists)
```

One command does it all: push preflight (`git push --dry-run`, so a push that would fail stops the release before
anything is changed) → verify → bump `package.json`, **every** `skills/<name>/SKILL.md` `metadata.version`, and
the `CHANGELOG.md` entry → commit + tag → `pnpm publish` → push branch and tag → create the GitHub Release, whose
notes are the same `CHANGELOG.md` section. The token must be allowed to write Releases (fine-grained:
`Contents: Read and write`; classic: `repo`). If `GITHUB_TOKEN` is missing or the Release call fails, the run only
warns — the registry publish stands — and `pnpm gh-release vX.Y.Z` repairs it afterwards (idempotent).

> ⛔ Pushing and publishing are reserved for the repository owner. Agents may run `pnpm verify`, `pack --dry-run`
> and `pnpm release --dry-run`, and may commit locally — nothing that changes public state. Details and rollback
> live in `AGENTS.md`.
