# Status

The MVP in `docs/changes/mvp/plan.md` is built, phases 0 to 7, and its automated Proof passes. Phase 8's hand walk-through is partly done (see "Still to do").

## How to run Accountable

You need two free tools installed once: **Node.js** (version 24 or later, from nodejs.org) and **uv** (from docs.astral.sh/uv). Then, in a terminal, in this folder:

1. `npm install` — once, with an internet connection. It downloads everything Accountable needs. The first time you start the app, uv also fetches Python 3.12 if you don't have it.
2. `npm run dev` — starts Accountable. When it says "Accountable is running. Open http://localhost:5173 in your browser", open that address. You land on the dashboard. Press Ctrl+C in the terminal to stop.
3. `npm run seed` — any time you want to wipe your data and start again from the sample data.

After step 1, Accountable works without an internet connection; its fonts are bundled. Your data is kept in `backend/data/accountable.db` on this computer. The app only listens on this computer (`127.0.0.1`).

`npm test` runs every test: backend (pytest), frontend (Vitest) and end-to-end (Playwright in your installed Google Chrome). The tests start their own copy of the app on other ports with their own database, so they never touch your data. Chrome must be installed.

## Done

- **Phase 0, skeleton:** root `package.json` with the `frontend` workspace and the `dev`, `seed`, `test` scripts; `pyproject.toml` and `uv.lock` (Python 3.12); `playwright.config.ts`. `npm run dev` runs `python -m accountable` (FastAPI on 127.0.0.1:8000) and Vite (port 5173, proxying `/api`) with `concurrently`.
- **Phase 1, data:** the four tables in `backend/accountable/crm/tables.py`, foreign keys on for every connection, `ON DELETE SET NULL`. Sample data in `crm/seed.py`, dated relative to today: 10 organizations in 9 industries, 25 contacts, 20 deals across all stages (3 late), 60 activities plus stage history, 3 overdue and 3 due-this-week follow-ups, one unlinked note. A new database is seeded at start-up.
- **Phase 2, API:** CRUD for organizations, contacts, deals and activities; delete-impact; `POST /api/deals/{id}/move`; timelines; `GET /api/dashboard`. Stage rules (E4, E6, E7, Decision 6) live only in `crm/pipeline.py` and are used by PATCH and move.
- **Phase 3, foundations:** brand tokens and mockup D's styles, bundled fonts, the Midnight shell with "All changes saved", the API client with the "Can't reach Accountable's server" state, and shared pieces (DataTable on TanStack Table 9, delete dialog with impact counts, form dialog, searchable select, badges, money).
- **Phases 4 and 5:** Organizations, Contacts (with status filter) and Deals tables and record pages; forms with validation next to each field; timelines with log, edit, delete and follow-up done; stage change from the deal page.
- **Phase 6, pipeline:** dnd-kit board with six columns, exact drop placement within and across columns, optimistic moves with rollback and a toast, live board, stage-bar and column totals, "+" per column, late cards, and keyboard moves (Space to pick up, arrows to move, Space to drop).
- **Phase 7, dashboard:** greeting and summary, three hero figures, revenue line chart with month strip, won and lost bars with win-rate ring, the top-down SVG funnel, follow-ups with mark-done, recent activity. Checked by eye against `docs/mockups/d-final-dashboard.png` and `d-final-pipeline.png`.
- **Proof, automated:** 102 backend tests, 62 frontend unit tests and 33 end-to-end tests, all passing under `npm test` on Windows (re-checked 2026-11-27). `npm test` exits non-zero if any test fails (checked with a deliberate failing test). `AGENTS.md` now tells agents to run it. Every end-to-end test fails on any browser console error.
- **Compared with the mockup (2026-11-27):** the dashboard and pipeline, screenshotted with Playwright at the mockup's width beside `d-final-dashboard.html` and `d-final-pipeline.html`. Fixed: chart month labels now in the sans face; the revenue chart is the mockup's height and grows to match the follow-ups panel; the Dashboard, Deals and Pipeline nav icons now match the mockup; Won and Lost cards are see-through white rather than faded; the Pipeline header spacing and search width match. Left on purpose: the follow-ups list shows every open follow-up and recent activity shows 10 entries (H5, H6), where the mockup shows 6 and 7; there's no "See all" link under recent activity, because there's no page for it to open.
- **Checked by hand:** each screen in Chrome with no console errors; `npm run seed` while the app is running resets the data; a change survives stopping and restarting the app; `npm run build -w frontend` bundles the fonts with no Google Fonts requests.

## Review findings (2026-11-27)

A review of the `mvp` branch against `main`, following `docs/REVIEW.md`, found no Important issues and these five smaller ones. All five are fixed, each with a test, and `npm test` passes.

1. **Spec:** the revenue chart lost its "USD" axis title in the mockup pass, but Decision 9 asks for it. *Fixed:* the title is back.
2. **Bug:** the Won and Lost column headers showed the last 6 months' value, but their count and cards covered every deal ever won or lost. With a search active, Won and Lost also ignored the search while the open columns didn't. *Fixed:* Won and Lost now hold only deals closed in the last 6 months, so count, total and cards agree, and the search filters every column.
3. **Bug:** a probability typed in the deal form that equals the stored one was ignored when the stage changed in the same save, which goes against Decision 6. *Fixed:* the form now sends a probability only when the user typed one, and the backend keeps any probability sent with a stage change.
4. **Bug:** if the first-run seed failed partway, the half-filled database file stayed, so the next start skipped seeding. *Fixed:* the first seed writes to a temporary file and moves it into place only when done.
5. **Security:** the backend didn't check the Host header, so a DNS-rebinding web page could reach the API on 127.0.0.1:8000. *Fixed:* the backend answers only requests addressed to `127.0.0.1` or `localhost`, and returns 400 for any other host.

## Changes from the plan

- A few small files the plan didn't list: `core/errors.py` and `crm/common.py` (shared error and query helpers), `backend/accountable/__main__.py` (starts the server on 127.0.0.1, so G8 can be tested), `shared/ui/SearchBox.tsx`, `shared/ui/SearchSelect.tsx`, `shared/lib/forms.ts`, `shared/api/hooks.ts`, and `src/test/render.tsx` for tests.
- Installed library versions are newer than the spec assumed: TanStack Table 9, React Router 8, Zod 4, Vite 8, Vitest 5, TypeScript 7.
- Keyboard moves on the board use a small custom rule (`features/pipeline/Board.tsx`): Left and Right go to the top of the next column; Up and Down swap with the neighbouring card. dnd-kit's default needed two presses to change column.

## Still to do (Phase 8)

- The full hand walk-through from a clean clone, following only this file, using every action the way a salesperson would (success criterion 9).
- A run with networking switched off.
- Checks on Mac and Linux. Only Windows has been tested.

## Known limitations

- No database migrations: tables are created from the code. If a later version changes them, run `npm run seed` (this wipes your data). Migrations come with Supabase.
- Search and sort happen in the browser, which suits one salesperson's data (Decision 11).
- The production build warns that its JavaScript bundle is over 500 kB. That doesn't matter for a local app; the app runs through `npm run dev`.

## Docs layout (2026-12-01)

The docs are set up for changes after the MVP. `docs/spec.md` now describes the whole product as it stands, including what the review fixes changed, and is the first thing to read. Each change gets a folder `docs/changes/<branch name>/` with its `intent.md` and `plan.md`; the MVP's are in `docs/changes/mvp/`. `docs/REVIEW.md` now flags code the spec doesn't describe. No code changed.

## Checks (2026-12-01, `harness` branch)

`npm run check` runs every check and fails if any fails, with a summary at the end: Prettier and ruff format; ESLint (recommended TypeScript, React Hooks and jsx-a11y rules) and ruff check; cyclomatic complexity at most 15 (ESLint `complexity`, ruff `C901`); tsc and ty; gitleaks over the git history and the files, allowing the git-ignored `.env`; and `npm test` with at least 80% unit test coverage on each side. `npm run check:quick` skips the end-to-end tests; `npm run format` fixes formatting. All pass.

What the checks found, and the fixes (no rule weakened):

- **Formatting:** the frontend, end-to-end tests and backend reformatted (Prettier at 100 columns, ruff format at 100).
- **ruff** (0.17's wider default rules): FastAPI routes now take `conn: Conn`, an `Annotated` dependency in `core/db.py`, instead of `Depends()` in a default (B008); `itertools.pairwise`; sorted imports; an explicit `check=False`; unused `noqa` comments removed.
- **ty:** new rows' ids come from `insert_row()` in `crm/common.py` (`RETURNING id`), not the optional `inserted_primary_key`; the dashboard's month and funnel totals are kept as typed counters, not mixed-type dicts; two `_read` helpers raise 404 directly.
- **ESLint:** `DealForm` splits its initial values in two (complexity 16) and reads its "probability typed" ref only in event handlers (React Hooks `refs` rule); the organizations total no longer recomputes every render; the search select names the popup it controls (`aria-controls`).
- **Accessibility (jsx-a11y):** `autoFocus` is gone. Dialogs already focus their first field; the activity form passes `initialFocus` so Description still gets focus. Pipeline cards are now a `div` with `role="button"`. **Behaviour change:** Enter on a focused card opens its deal (before, Enter started a drag, so a card couldn't be opened from the keyboard). Space still picks up and drops. `docs/spec.md` P6 says so.
- **Coverage:** backend 98%. Frontend was 46%; new unit tests for every page, the app shell, the pipeline's drag logic and the API client bring it to about 91% of lines (86% of branches). Test data builders are in `frontend/src/test/data.ts`; `renderApp(path)` renders the whole app at an address.
- **Tooling notes:** typescript-eslint can't use TypeScript 7, so the repo root installs TypeScript 6 for ESLint only; the frontend's `tsc` is still 7. ESLint is 9 because jsx-a11y doesn't support 10 yet. gitleaks isn't an npm or Python package, so `scripts/gitleaks.mjs` downloads the official 8.30.1 release once, checks its SHA-256, and keeps it in `node_modules/.cache`. It fails if `.env` exists and git doesn't ignore it.

## Hooks (2026-12-01, `harness` branch)

- **lefthook pre-commit** (`lefthook.yml`, installed by `npm install`): Prettier and ruff format the staged files and re-stage them, then lint, types, and gitleaks on the staged changes only (`scripts/gitleaks.mjs --staged`). No tests. Stops at the first failure. About 7 seconds.
- **Claude Code Stop hook** (`.claude/hooks/stop-check.mjs`): runs `npm run check:quick` (about 35 seconds) when the agent finishes a turn. On failure it blocks once and sends back only the failing checks' output and the summary. When the agent is already continuing because of the hook (`stop_hook_active`), it lets it stop, so it can't loop.
- **Claude Code PreToolUse hook** (`.claude/hooks/protect-env.mjs`): denies Edit, Write, MultiEdit and NotebookEdit on any file named `.env`, and any Bash or PowerShell command that names `.env` (reads too, since a shell can write in too many ways to tell apart). `.env.example` is allowed. If it can't read its input it blocks (fails closed). The existing `Read(./.env)` deny rule already stops Write and Edit on `.env` before hooks run, so the hook is a second layer there and the only guard for shell commands. Side effect: a shell command that merely mentions `.env` in text is blocked too; use the Edit tool for such text.
- **Tested:** the pre-commit hook formatted and re-staged a badly formatted file then failed on a lint error; passed on clean code; and refused a real `git commit` containing a fake GitHub token (HEAD unchanged). The Stop hook, given a lint error, returned `decision: block` with just the lint output and summary; given `stop_hook_active: true` it exited at once; on the clean tree it passed silently. The `.env` guard denied a live Bash command and gave the right answer in 10 pipe-tested cases (Windows and POSIX paths, `.env.example`, shell writes, bad input).

## CI (2026-12-01, `harness` branch)

`.github/workflows/ci.yml` has one job, `check`, on every push to any branch, with no secrets and read-only permissions. It checks out the full history, runs `node scripts/gitleaks.mjs` first (the runner's own Node; it downloads and verifies gitleaks, then scans the history and the files) so a leaked secret fails the run straight away, then installs Node (LTS) and the latest uv, runs `npm ci` and `uv sync --locked`, and runs `npm run check`. The end-to-end tests use the Google Chrome already on GitHub's runner. On failure it uploads `playwright-report/` and `test-results/` (traces) as the `playwright-report` artifact. Actions: checkout v7, setup-node v7, upload-artifact v7, and setup-uv pinned to `v10.4.1` (setup-uv has no major tags). Playwright now also writes its HTML report (`open: "never"`) so there's a report to upload. Checked locally: the YAML parses, each action input exists in that version's `action.yml`, and the HTML report is written. It hasn't run on GitHub yet; the first push will show.

## Dark mode (2026-12-01, `dark-mode` branch)

Built from `docs/changes/dark-mode/plan.md`, phases 0 to 4.

- **Done:** every color is a token in `frontend/src/shared/styles/tokens.css`, light values on `:root` and dark values under `:root[data-theme="dark"]`, with `color-scheme: dark`. `global.css`, the stage, status and activity colors in `stages.ts`, the funnel, both charts, the timeline icons, the stage bar and the band text all use tokens. `shared/lib/theme.ts` reads, saves (`accountable-theme` in localStorage) and applies the mode; an inline script in `index.html` applies a saved dark mode before the first paint. `ThemeToggle` (moon/sun, labelled and with a tooltip) sits after "All changes saved" in the top bar. Toasts follow the mode through Sonner's `theme` prop and its color variables, set from tokens.
- **Proof:** `theme.test.ts`, `ThemeToggle.test.tsx` (including its place in the top bar), `contrast.test.ts` (53 text and mark pairs in each mode, from `tokens.css`), `tokens.test.ts` (no color literal in any `.ts`/`.tsx` file), updated `stages.test.ts` and `Badges.test.tsx`, and `e2e/theme.spec.ts` (fresh visit light; toggle; reload with the app's script held back to prove no flash; every main page, a dialog and a toast dark; back to light). `npm run screenshots` saved `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png` and `pipeline-dark.png` in `docs/changes/dark-mode/`; `e2e/screenshots.spec.ts` is skipped by `npm test`.
- **Light mode unchanged:** full-page screenshots of the dashboard, the three tables, the three record pages, the pipeline, a form dialog and a delete dialog, taken before any change (clock fixed, timestamps masked), matched pixel for pixel after Phase 1; after Phase 2 and 3 the only difference was the toggle in the top bar.
- **Dark mode checked by eye** in screenshots of every page plus chart tooltips, a drag in progress with its drop slot, forms with errors, the searchable select, the native date and select fields, an empty search, the delete dialog, a toast and the server-down panel.

Changes from the plan and the spec:

- **The stylesheet now loads from `index.html`**, not from `main.tsx`. Under `npm run dev`, Vite injected the CSS from JavaScript, so the page had no styles at all until the app's code ran, and a dark-mode user would have seen a white flash on every load. The end-to-end test caught it. The production build was already fine.
- **Light mode falls short of AA in more places than the spec said.** The spec listed two exceptions (white on Cerulean and Raspberry fills). Measuring every pair found 17 light pairs below the rule, all unchanged from before: the see-through quiet text, links, small Sea Green and Marigold text, Sea Green, Marigold and Coral chart marks on white, and the pale field and checkbox edges. Since light mode must not change, `contrast.test.ts` pins each at today's value and `spec.md` (Contrast) now lists them. Fixing them is a light-mode design change for another time.
- **Three dark-mode surfaces differ from the spec's first draft**, found in the visual pass, and `spec.md` now says so: the dialog overlay is the page color at 80% (with a black overlay the black dialog vanished into the black panels behind it); menus and chart tooltips use a lifted `#0A2C38` (black ones had no visible edge over black panels and dialogs); and the chart hover lines are a token too (Recharts' default grey, unchanged in light, was glaring on black). The selected-tab and calendar-tile color is `#083D50`, deep enough for quiet text on it to pass 4.5:1.
- The plan's Phase 2 placeholder dark values were skipped: the spec's values went in directly and were then tuned against the contrast test.
- Small extra tokens beyond the plan's list: `--float`, `--chart-cursor-line`, `--toast-*` (Sonner's own light defaults, so toasts are unchanged in light), and `--on-fill-soft` (white in dark, so the overdue tile's month passes).

Review findings (2026-12-02), against `docs/REVIEW.md`. None Important. **Not fixed yet:**

1. **Spec (contrast):** in dark mode the pipeline's stage bar puts New (`#0c6a8a`) and Lost (`#c9264d`) on the `#0b4f66` band at about 1.5:1 and 1.6:1, under the 3:1 the spec asks of chart marks. `contrast.test.ts` checks marks only on `panel`, never on `bar`.
2. **Docs:** this section said "Not committed" after it was committed. Fixed by the improve step, and `AGENTS.md` now says not to record commit state here.
3. **Plan:** `.gitattributes` (`* text=auto eol=lf`) was added, but neither the plan nor this file mentions it.
4. **Test:** the contrast pair "text on a pale tint in a panel" measures `text` on `page`; the dark pale tints (`--green-pale`, `--drop-slot`) aren't checked.
5. **Comment:** `StageBar.tsx` says Negotiation is Midnight, which is true only in light mode.

## Before building

- The MVP's intent and plan (now in `docs/changes/mvp/`), `docs/spec.md` (12 agreed decisions) and mockups A to D with D chosen were written and agreed before any code. The code layout groups by business area: backend `core/` and `crm/`, frontend `shared/` and `features/<area>/`.
