# Status

The MVP in `docs/changes/mvp/plan.md` is built, phases 0 to 7, and its automated Proof passes. Phase 8's hand walk-through is partly done (see "Still to do"). Nothing from the build is committed yet.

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
- The plan says to commit after each phase. Commits are left to you, so nothing is committed.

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

## Before building

- The MVP's intent and plan (now in `docs/changes/mvp/`), `docs/spec.md` (12 agreed decisions) and mockups A to D with D chosen were written and agreed before any code. The code layout groups by business area: backend `core/` and `crm/`, frontend `shared/` and `features/<area>/`.
