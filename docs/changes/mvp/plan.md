# Plan: building the Accountable MVP

This plan builds what `docs/spec.md` describes, to meet `docs/changes/mvp/intent.md`. Requirement IDs (G1, T1, E4 and so on) and Decision numbers refer to the spec. Nothing has been built yet: the repo holds only docs, mockups and the course material.

## Files that change

### New files

**Repo root**

| File | Purpose |
|---|---|
| `package.json` | npm workspace (`frontend`), scripts `dev`, `test`, `seed`, plus `test:backend`, `test:frontend`, `test:e2e`; dev dependencies `concurrently` and `@playwright/test` |
| `package-lock.json` | npm lock file |
| `pyproject.toml`, `uv.lock` | Python 3.12 project: FastAPI, uvicorn, SQLAlchemy, Pydantic; dev group pytest, httpx. Declares `backend/accountable` as the package, so `uv run uvicorn accountable.main:app` and `pytest` work from the repo root |
| `.gitignore` | adds `node_modules/`, `.venv/`, `backend/data/`, `e2e/.data/`, `test-results/`, `playwright-report/`, `frontend/dist/` (or updates the existing one) |
| `playwright.config.ts` | uses installed Chrome (`channel: "chrome"`), starts its own backend and frontend on test ports with a test database, one worker |
| `scripts/` (only if needed) | small Node helpers that keep `dev` and `test` working the same on Windows, Mac and Linux |

**Backend** (`backend/`), grouped by area as in the spec's repository layout: `core/` for what every area needs, `crm/` for the MVP. Each area module holds its own routes and queries; there is no separate service layer.

| File | Purpose |
|---|---|
| `accountable/__init__.py`, `core/__init__.py`, `crm/__init__.py` | packages |
| `accountable/main.py` | `create_app()`: builds the app, includes the CRM router, and at start-up creates tables and seeds a new database file (S4) |
| `accountable/core/config.py` | database path from `ACCOUNTABLE_DB` (default `backend/data/accountable.db`), host `127.0.0.1` (G8), port |
| `accountable/core/db.py` | SQLAlchemy Core engine, the one `MetaData`, foreign keys switched on for every connection, `get_conn` dependency |
| `accountable/core/clock.py` | local "today" and "now", so tests can fix the date |
| `accountable/crm/tables.py` | the four tables, on the shared `MetaData` |
| `accountable/crm/schemas.py` | Pydantic request and reply models, with the validation rules V1 to V3 |
| `accountable/crm/organizations.py` | routes and queries: list with counts and open value (O1), read with contacts and deals (O2), create, update, delete and delete-impact (D1) |
| `accountable/crm/contacts.py` | routes and queries: list, read with organization, deals and timeline (C3, C4), create, update, delete and delete-impact (D2, D3) |
| `accountable/crm/deals.py` | routes and queries: list with expected revenue and late flag (E1, E2, E5, Decision 3), read with timeline (E3), create, update (through `pipeline.py`), move endpoint, delete and delete-impact (D3, Decision 5) |
| `accountable/crm/pipeline.py` | stage list, order, labels and usual probabilities; the stage rules E4, E6, E7 and Decision 6; positions, move and renumber (P3, P5, P7). Used by both deal update and move |
| `accountable/crm/activities.py` | routes and queries for activities (A1, A2); deal timeline, contact timeline (C4, A3), recent activity (H5) |
| `accountable/crm/dashboard.py` | route and figures H1 to H6, the funnel (Decision 4) |
| `accountable/crm/seed.py` | sample data with dates relative to today (S1 to S3, Decision 12); runnable as `uv run python -m accountable.crm.seed` |
| `tests/conftest.py` | temporary database per test, fixed clock, app from `create_app()`, API client, small factories |
| `tests/core/test_*.py`, `tests/crm/test_*.py` | backend unit tests listed under Proof |

**Frontend** (`frontend/`), grouped by area: `src/features/<area>/` holds an area's pages, query hooks and forms; `src/shared/` holds what several areas use. Each feature's `api.ts` holds its types and TanStack Query hooks.

| File | Purpose |
|---|---|
| `package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html` | React + TypeScript + Vite app, `/api` proxy to the backend, Vitest config |
| `src/main.tsx`, `src/App.tsx` | entry, React Router routes, TanStack Query provider, toasts |
| `src/shared/styles/tokens.css`, `global.css` | brand colors, surfaces, radii, shadows, type scale; bundled fonts |
| `src/shared/api/client.ts` | typed fetch with error handling ("Can't reach Accountable's server") |
| `src/shared/lib/money.ts`, `dates.ts`, `stages.ts` | formatting (Decision 9), date labels ("7 days overdue"), stage names, colors (Decision 8) and usual probabilities |
| `src/shared/ui/TopBar.tsx`, `PageBand.tsx`, `Panel.tsx` | the Midnight shell from mockup D |
| `src/shared/ui/DataTable.tsx` | TanStack Table with search, sort, row actions, "No matches" (T1 to T5) |
| `src/shared/ui/ConfirmDelete.tsx`, `FormDialog.tsx` | delete dialog with impact counts (T4); dialog wrapper for forms |
| `src/shared/ui/Badges.tsx`, `Money.tsx`, `EmptyState.tsx`, `ServerDown.tsx` | stage, status and Late badges; money display; empty and error states |
| `src/features/organizations/` | `OrganizationsPage.tsx`, `OrganizationPage.tsx`, `OrganizationForm.tsx`, `api.ts` (O1, O2) |
| `src/features/contacts/` | `ContactsPage.tsx` with status filter, `ContactPage.tsx`, `ContactForm.tsx`, `api.ts` (C1 to C4) |
| `src/features/deals/` | `DealsPage.tsx`, `DealPage.tsx`, `DealForm.tsx`, `api.ts` (E1 to E3) |
| `src/features/activities/` | `Timeline.tsx` with edit, delete and follow-up toggle, `ActivityForm.tsx`, `api.ts` (A1 to A4); used by the contact and deal pages |
| `src/features/pipeline/` | `PipelinePage.tsx`, `Board.tsx`, `Column.tsx`, `DealCard.tsx` (with the organization initials), `StageBar.tsx`, `reorder.ts` (board reorder and totals), `api.ts` with the optimistic move (P1 to P7) |
| `src/features/dashboard/` | `DashboardPage.tsx`, `HeroFigures.tsx`, `RevenueChart.tsx`, `WonLostChart.tsx`, `Funnel.tsx`, `FollowUps.tsx`, `RecentActivity.tsx`, `api.ts` (H1 to H7); Recharts for the line and bar charts, SVG for the funnel |
| `src/**/*.test.ts(x)`, `src/test/setup.ts` | frontend unit tests listed under Proof, next to the code they test |

**End-to-end** (`e2e/`)

| File | Purpose |
|---|---|
| `fixtures.ts` | a page fixture that fails the test on any console error or page error (G7) |
| `global-setup.ts` | resets the test database to the sample data before the run |
| `*.spec.ts` | the end-to-end tests listed under Proof |

### Changed files

| File | Change |
|---|---|
| `docs/STATUS.md` | after each phase: what's done; at the end, how to install and run (Decision 10) |
| `docs/spec.md` | only if building shows the spec is wrong or unclear; any change is agreed first |

`README.md`, `AGENTS.md`, `course/`, `community_contributions/` and `docs/mockups/` don't change.

## Order of work

Each phase ends with its tests passing under `npm test`, `docs/STATUS.md` updated, and a commit on `mvp`. A phase doesn't start until the one before is green.

### Phase 0: Skeleton and commands

1. Root `package.json` with the `frontend` workspace; `pyproject.toml` with uv; `.gitignore`.
2. Minimal FastAPI app with `GET /api/health`, listening on `127.0.0.1`.
3. Vite + React + TypeScript app showing a placeholder page that calls `/api/health` through the proxy.
4. `npm run dev` runs both with `concurrently` and prints the address. `npm run seed` runs a stub seed. `npm test` runs pytest, Vitest and Playwright in turn and fails if any fails.
5. Playwright config with installed Chrome, test ports, test database and the console-error fixture; one smoke test.
6. Check `npm install`, `npm run dev` and `npm test` on Windows (this machine) from a clean clone.

**Done when:** the three commands work, and the smoke test opens the app in Chrome with no console errors.

### Phase 1: Data model and sample data

1. `core/config.py`, `core/db.py`, `core/clock.py`; `crm/tables.py` exactly as the spec's data model, foreign keys on, `ON DELETE SET NULL` where specified.
2. Stage list and usual probabilities in `crm/pipeline.py`.
3. `crm/seed.py`: about 10 organizations, 25 contacts, 20 deals, 60 activities, stage-change history, positions in each column, dates relative to today (S1 to S3, Decision 12). Deterministic for a given "today".
4. Start-up seeds a missing database (S4); `npm run seed` wipes and refills.

**Done when:** the backend seed and database tests pass.

### Phase 2: Backend API and rules

1. Schemas with validation (V1 to V3).
2. CRUD routers for organizations, contacts, deals, activities, with list replies carrying counts, names, expected revenue and the late flag.
3. Stage rules in `crm/pipeline.py`: probability on stage change (E4, Decision 6), stage-change entries (E6), close date on Won or Lost (E7, Decision 2). Used by PATCH and move.
4. Move and renumber in `crm/pipeline.py`, and `POST /api/deals/{id}/move` in `crm/deals.py`: insert at an index, renumber source and target columns in one transaction; new deals and form stage changes go to the top (P5, P7).
5. Deletes and delete-impact (D1 to D3, Decision 5): stage changes deleted with their deal; other activities unlinked.
6. Timelines (C4, A3, A4) and `GET /api/dashboard` (H1 to H6, funnel per Decision 4, unlinked activities per Decision 1).

**Done when:** every backend test listed under Proof passes.

### Phase 3: Frontend foundations

1. Tokens and global styles from `docs/BRAND.md` and mockup D; bundled fonts (no Google Fonts at run time).
2. Shell: Midnight top bar with the five links and "All changes saved", page band, panels.
3. API client, types, Query hooks; "Can't reach Accountable's server" state.
4. Shared pieces: DataTable, ConfirmDelete, form dialog, badges, Money, Timeline, EmptyState, toasts.
5. `shared/lib/` helpers for money, dates and stages.

**Done when:** the shell renders every route, and the `lib` and shared component unit tests pass.

### Phase 4: Organizations and Contacts

1. Organizations table (O1) and page (O2), with add, edit, delete and its impact dialog.
2. Contacts table with status filter (C1, C2) and page with organization, deals and timeline (C3, C4).
3. Log, edit and delete activities from a contact; follow-up toggle (A1, A2, A4).

**Done when:** the organizations and contacts end-to-end tests pass.

### Phase 5: Deals

1. Deals table with Late badges (E1, E2) and deal form (organization's contacts listed first, Decision 7; probability follows stage, Decision 6).
2. Deal page with stage change and timeline (E3); activities on a deal show on its main contact's timeline (A3).
3. Delete a deal (D3).

**Done when:** the deals and activities end-to-end tests pass.

### Phase 6: Pipeline

1. Board with dnd-kit: six columns, cards as in mockup D, drag across and within columns to the exact drop place, keyboard moves (P1 to P3, P6).
2. Optimistic move with rollback and toast; stage bar, board totals and column totals update at once (P4, G6).
3. "+" per column opens the deal form at that stage; new deal at the top (P5).
4. Drag styling: lifted card, faded old place, pale Sea Green column, slot.

**Done when:** the pipeline end-to-end tests pass, including refresh after a drop.

### Phase 7: Dashboard

1. Midnight band: greeting, one-line summary, three hero figures (H1).
2. Revenue line chart with monthly strip (H2); won and lost bar chart with win-rate ring (H3).
3. Top-down SVG funnel with leader-line labels (H4).
4. Follow-ups with calendar tiles and mark-done (H6); recent activity timeline (H5).
5. Refetch on visit and after any change (H7).

**Done when:** the dashboard unit and end-to-end tests pass, and the page matches `docs/mockups/d-final-dashboard.png` by eye.

### Phase 8: Finish and prove

1. Full `npm test` run from a clean clone.
2. The hand walk-through for success criterion 9 (see Proof), in Chrome, with the console open.
3. Fix what it finds; check speed on every screen (G6).
4. `docs/STATUS.md`: what's done, and setup for a non-technical person (install Node.js and uv, `npm install`, `npm run dev`, `npm run seed`).

**Done when:** all of Proof is met.

## Risks

| Risk | Effect | How we handle it |
|---|---|---|
| **Cross-platform commands.** `uv` not on PATH, shell differences, Windows paths and process cleanup when stopping `concurrently`. | `npm run dev` or `npm test` works on one OS but not another (G4, success criterion 1). | npm scripts only call `uv`, `vite`, `concurrently` and Node, with no shell-specific syntax; database paths built with `pathlib`. Phase 0 tests on Windows; Mac and Linux checked before Phase 8 ends if a machine is available, otherwise noted in `STATUS.md`. |
| **Dates and "today".** The seed, late flags, overdue follow-ups and month buckets all depend on the current date and time zone. | Flaky tests near midnight or month ends; figures that don't match. | One `core/clock.py` for local "today"; backend tests fix the date. Month buckets and late checks use local dates in the backend only, and the frontend shows what the backend returns. Pick a test date near a month boundary to catch edge cases. |
| **Drag-and-drop between columns with exact placement.** dnd-kit multi-container sorting is fiddly, and Playwright drags can be flaky. | Cards land in the wrong place, or end-to-end tests fail at random. | Follow dnd-kit's multi-container sortable pattern; keep reorder logic in a pure `features/pipeline/reorder.ts` function with unit tests; server returns the same order. In Playwright, drag with stepped mouse moves, and also test the keyboard path (P6), which is steady. |
| **Optimistic updates going out of step.** Board shows one order, server saved another. | Wrong order after refresh (success criterion 4). | Server is the truth: after every move, refetch the board; on error, roll back and show a toast. End-to-end test reloads after drops and checks the order. |
| **Stage rules applied in more than one place.** | PATCH and move behave differently. | One module, `crm/pipeline.py`, for E4, E6, E7, called by both; tests run the same cases through both paths. |
| **Deletes with mixed rules.** Stage changes are deleted with a deal, other activities are unlinked; SQLite foreign keys are off unless switched on. | Orphaned rows or lost activities (D1 to D3). | Switch on foreign keys per connection; delete stage changes explicitly in the deal-delete transaction; tests for each delete case. |
| **Funnel and charts.** The top-down funnel is custom SVG; Recharts can log warnings when containers have no size. | Odd shapes with unusual data (one stage, zero values); console warnings that fail end-to-end tests (G7). | Funnel geometry in a pure function with tests for empty, single-stage and zero cases; give charts fixed-height containers. |
| **Test isolation.** End-to-end tests change data; a running dev server could clash on ports or the database. | Tests touch real data or depend on each other's order. | Tests use their own database file and ports; global setup reseeds; one worker; each test makes uniquely named records and checks before-and-after differences, not fixed totals. |
| **Proving "after a restart" and the reset command.** Restarting the server inside a Playwright run is awkward. | Success criteria 2 not fully covered by automation. | Backend tests open a fresh app on the same database file and run the seed module as a subprocess; the hand walk-through restarts the real app and runs `npm run seed`. |
| **Offline use.** Fonts or packages fetched at run time. | Breaks without internet (G4). | Fonts from `@fontsource` packages; the hand walk-through runs once with networking off. |
| **No migrations.** Tables are created from `MetaData`; a schema change later needs a reset. | Existing local data breaks after an update. | Acceptable for the MVP (one user, reset command exists); noted in `STATUS.md`. Migrations come with Supabase later. |
| **Scope creep from the mockups.** Mockups show small extras. | Work beyond the spec. | Build only what the spec lists; the spec wins over the mockups. |

## Proof

The MVP is done when all of the following pass and the hand walk-through is complete. Each test names the requirements it covers.

### Backend unit tests (pytest, `backend/tests/`)

Test files mirror the package, plus two for behavior that spans modules (deletes and persistence).

| File | Tests |
|---|---|
| `core/test_db.py` | tables match the data model; foreign keys are on; `ACCOUNTABLE_DB` points to a separate file |
| `crm/test_seed.py` | counts and spread match S1 to S3 (industries, statuses, all six stages, at least 3 late deals, at least 3 overdue and 3 due-soon follow-ups, contacts and deals without an organization); dates are relative to the fixed today; every deal past New has stage history; positions are 0..n−1 in each column; a missing database is created and seeded at start-up (S4); running the seed module as a subprocess resets changed data |
| `crm/test_organizations.py` | create, read with contacts and deals, update, delete; list counts and open value (O1); name required (V1) |
| `crm/test_contacts.py` | create, read with organization, deals and timeline; status defaults to lead; bad status and bad email refused (V3); name required |
| `crm/test_deals.py` | create with required fields only; value whole and ≥ 0, probability 0 to 100 (V2); new deal takes its stage's probability unless one is given (E4); expected revenue (E5); late flag true, false, and false with no close date (Decision 3); new deal goes to the top of its column (P5) |
| `crm/test_pipeline.py` | stage rules, through both PATCH and move: probability resets on stage change; a probability typed in the same save is kept (Decision 6); a hand-set probability is kept while the stage stays; a stage-change entry with the right text and time (E6); Won or Lost sets an empty or future close date to today and keeps a past one (E7, Decision 2); no entry when the stage doesn't change; a form stage change puts the deal at the top of the new column (P7) |
| `crm/test_pipeline.py` (continued) | move within a column up and down; move to another column at top, middle and end; positions stay 0..n−1 in both columns; index past the end goes last; the whole move is one transaction |
| `crm/test_activities.py` | create on a contact or a deal, not both and not neither; edit; delete; follow-up done toggle; stage-change entries can't be edited or deleted (Decision 5) |
| `crm/test_activities.py` (continued) | deal timeline is its activities and stage changes, newest first; contact timeline adds activities and stage changes from deals where they're main contact, each saying which deal (C4, A3); changing a deal's main contact moves those entries |
| `crm/test_deletes.py` | delete-impact counts for each kind; deleting an organization keeps contacts and deals with no organization (D1); deleting a contact keeps deals with no main contact (D2); deleting a contact or deal keeps its notes, calls and emails unlinked, and deleting a deal removes its stage changes (D3, Decision 5) |
| `crm/test_dashboard.py` | on a small known data set with a fixed today: open value, expected revenue, revenue and deals won this month, win rate (H1); six months of revenue and of won and lost counts, current month included (H2, H3); funnel values and counts, including a lost deal reaching the stage before Lost (H4, Decision 4); latest 10 recent entries, with unlinked ones marked (H5, Decision 1); follow-ups not done, overdue first then soonest, unlinked open ones included (H6); figures change after marking a deal Won and after adding a follow-up (H7) |
| `crm/test_persistence.py` | data written through the API is there after a fresh app opens the same database file (G3) |
| `core/test_config.py` | the server binds to `127.0.0.1` (G8) |

### Frontend unit tests (Vitest, `frontend/src/`)

| File | Tests |
|---|---|
| `shared/lib/money.test.ts` | `$48,500 USD`; short forms `$1.2M USD`, `$40K`; zero; whole dollars (Decision 9) |
| `shared/lib/dates.test.ts` | "12 Dec 2026", "Today, 10:42", "7 days overdue", "Tomorrow", "In 3 days" |
| `shared/lib/stages.test.ts` | stage order, names, colors (Decision 8), usual probabilities (E4) |
| `features/pipeline/reorder.test.ts` | reorder within a column; move across columns to an exact index; board and column totals and expected revenue after a move (P3, P4) |
| `shared/ui/DataTable.test.tsx` | search filters as you type, ignoring case (T1); header click sorts and reverses for text, numbers and dates (T2); "No matches" with clear (T5); row actions don't open the record (T3) |
| `shared/ui/ConfirmDelete.test.tsx` | names the record and shows the impact counts and wording (T4) |
| `features/*/…Form.test.tsx` | required fields and errors next to fields, nothing saved (V1, V4); email format (V3); value and probability ranges (V2); deal form lists the organization's contacts first (Decision 7); probability follows the chosen stage until typed (Decision 6) |
| `shared/ui/Badges.test.tsx` | right colors and labels; Late shown only when the flag is set (E2) |
| `features/activities/Timeline.test.tsx` | newest first; icons per type; follow-up date and done state; stage changes without edit or delete (A4, Decision 5); "from deal" label on contact timelines (C4) |
| `features/dashboard/Funnel.test.tsx` | slices narrow with value; labels show full USD values, deal counts and "% carried on"; empty, single-stage and zero-value data draw without errors (H4) |
| `features/dashboard/FollowUps.test.tsx` | overdue group first with Raspberry styling; checkbox calls mark-done (H6) |
| `shared/ui/ServerDown.test.tsx` | shows the "Can't reach Accountable's server" message when the API fails |

### End-to-end tests (Playwright with installed Chrome, `e2e/`)

Every test uses the console-error fixture, so any browser console error fails it (G7).

| File | Tests | Success criteria |
|---|---|---|
| `smoke.spec.ts` | the app opens on the dashboard with sample data; every top-bar link opens its screen with data | 1 |
| `organizations.spec.ts` | add with name only; search finds it; sort by a column both ways; edit; delete shows the impact dialog; after delete its contacts and deals remain with no organization; changes survive a reload | 2, 3 |
| `contacts.spec.ts` | add a lead, a qualified contact and a customer; status filter with counts, combined with search; contact page shows organization, deals and timeline; delete keeps their deals with no main contact; reload keeps changes | 2, 3 |
| `deals.spec.ts` | add with name, stage and value only; probability follows the stage; late deals show a Late badge; deal page shows organization, main contact and timeline; changing stage on the page adds "Moved from X to Y"; delete with impact dialog; reload keeps changes | 2, 3, 4, 5 |
| `activities.spec.ts` | log a note, call and email on a contact and a deal; newest first; an activity on a deal shows on its main contact's timeline; edit and delete; add a follow-up and see it on the dashboard; mark it done and see it leave | 5 |
| `pipeline.spec.ts` | drag a card to another column: stage and probability change in the deals table; drag within a column higher and lower; drop between two cards in another column lands exactly there; board, stage bar and column totals change at once; order and stage stay after reload; move a card with the keyboard; add a deal with a column's "+" and see it at the top at that stage; late cards stand out | 4 |
| `dashboard.spec.ts` | hero figures, line chart, bar chart, funnel, follow-ups and recent activity are present and match the API's figures; mark a deal Won and see revenue won, deals won and recent activity change; a stage change appears in recent activity | 6, 7 |
| `speed.spec.ts` | each screen shows its content, and a save or drop updates the screen, within 1 second on the test machine | 8 |

### By hand, before calling it done (success criterion 9)

In a real Chrome window with the console open, after a fresh `npm run seed`:

1. Start with `npm run dev` from a clean clone, following only `docs/STATUS.md`.
2. Use every section and every action above the way a salesperson would, and compare each screen by eye with the brand and `docs/mockups/d-final-*.png`.
3. Stop the app, start it again, and check every change is still there.
4. Run `npm run seed` and check the sample data is back.
5. Turn networking off and check the app still works, fonts included.
6. Note any console error, slow screen or mismatch, fix it, and repeat the affected steps.
