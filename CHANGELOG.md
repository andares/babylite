# Changelog

Release history for `@andares/babylite`, newest first. `pnpm release <bump>`
prepends the section for each release — the commit subjects since the previous
tag — so this file and the GitHub Release always cover the same range.

## [2.1.0] - 2026-12-18

- feat: add moonbit development cheatsheet skill
- chore(gamedev-cheatsheet): sync upstream and switch concepts to slug-only names

## [2.0.2] - 2026-11-12

- feat: route pnpm release through CI

## [2.0.1] - 2026-11-12

- ci: publish via npm trusted publishing

## [2.0.0] - 2026-11-03

- Ship the fetcher, and map the concepts onto Unity and Godot
- Verify cleanly without the fetched snapshot
- Turn the repository into a multi-skill collection
- Point the local install at the standard CLI, not a bespoke script

## [1.1.2] - 2026-10-17

- Drop the release gates: the prohibition is a rule, not a lock
- Take Release notes from the changelog instead of GitHub's generator

## [1.1.1] - 2026-10-17

- Explain which permission a rejected token is missing

## [1.1.0] - 2026-10-17

- Record every release in CHANGELOG.md
- Repair a missing GitHub Release, and fail before a version is stranded
- Record the README, symlink and freshness rules in AGENTS.md
- Ship an English README by default, with the Chinese copy beside it
- Point at the official docs when the local snapshot is stale
- Refuse to install through a symlinked target
- Document the npx failure when run inside this repository
- Rewrite the install section around the shared .agents/skills directory
- Make the human-only push rule explicit
- Reserve releases for the repository owner

## [1.0.1] - 2026-09-14

- Initial release: offline snapshot of the Babylon Lite docs, the effect index
  (effect → API → topic), and the `babylite` installer CLI.
