# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- Read `docs/spec.md` first for the product summary and index, then read only the files in `docs/specs/` for the areas the current change touches. Keep the spec area files affected by a change up to date in that same change.
- Each change has a folder at `docs/changes/<branch name>/`, containing `intent.md` and `plan.md`.
- Read only the folder for the current change. Do not read other change folders.
- `docs/STANDARDS.md`: enforceable project standards
- `docs/TECH_STACK.md`: the stack
- `docs/BRAND.md`: the look, for UI work
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

## Checks

- `npm run check` runs formatting, lint, type checks, secret scanning, unit tests, and end-to-end tests.
- `npm run check:quick` runs the same checks without end-to-end tests.
- `npm run format` fixes frontend and backend formatting.

## Deploy

- After review fixes and before the merge, follow `docs/IMPROVE.md`.
