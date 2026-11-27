# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `docs/BRAND.md`: the look, for UI work
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

## Testing

- `npm test` runs every test (backend pytest, frontend Vitest, end-to-end Playwright in installed Chrome) and fails if any test fails. The end-to-end tests start the app themselves on their own ports and database, so nothing else needs to be running.
- Run `npm test` before saying a piece of work is done, and fix any failures.
