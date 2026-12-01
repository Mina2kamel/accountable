# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: read this first. It describes the whole product as it stands today, and it's the authority on what Accountable does
- `docs/changes/<branch name>/`: one folder per change, holding that change's `intent.md` (what it's for) and `plan.md` (how it's built). Read only the current change's folder, the one named after the branch you're on. The other folders are history; don't read them
- `docs/STANDARDS.md`: the coding standards every change follows
- `docs/TECH_STACK.md`: the stack
- `docs/BRAND.md`: the look, for UI work
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work. When a change alters what the product does, update `docs/spec.md` in the same branch so it still describes the product as it stands

## Checks

- `npm run check` runs every check: formatting, lint, complexity, types, secrets, and `npm test` with coverage. It fails if any of them fails, and ends with a summary.
- Run `npm run check` before saying a piece of work is done, and fix what it finds without weakening any rule. If a rule doesn't suit, ask first.
- `npm run check:quick` skips the end-to-end tests, for quick feedback while working. `npm run format` fixes the formatting.

## Testing

- `npm test` runs every test (backend pytest, frontend Vitest, end-to-end Playwright in installed Chrome) and fails if any test fails. The end-to-end tests start the app themselves on their own ports and database, so nothing else needs to be running.
- `npm test` is part of `npm run check`. Unit test coverage must stay at 80% or more on both backend and frontend.
