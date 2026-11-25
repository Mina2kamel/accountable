# Spec: the Accountable MVP

This spec turns `docs/intent.md` into requirements and a design. Where the two disagree, the intent wins and this spec gets fixed. The look follows the brand skill (`.claude/skills/brand/`).

## Concerns

Each concern has a proposed answer. The spec below already follows the proposal, so only a different answer needs a change.

1. **Unlinked activities and the dashboard.** This is still open in the intent. When a contact or deal is deleted, its activities stay but appear on no timeline. **Proposal:** unlinked activities still appear in the dashboard's recent activity, and open follow-ups still appear in the dashboard's follow-ups, each labelled "No longer linked". They can be marked done or deleted from the dashboard. There's no way to re-link them in the MVP.
2. **Which contact a deal's activity shows under.** An activity logged on a deal also shows on the timeline of the deal's main contact. **Proposal:** it shows under the deal's current main contact, so if that changes, the activity moves to the new contact's timeline. The activity stores only the deal.
3. **Stage-change entries.** **Proposal:** they're written by the app, appear on the deal's timeline, the main contact's timeline and the dashboard's recent activity, and can't be edited or deleted. Deleting the deal leaves them unlinked, as with other activities.
4. **The close date of Won and Lost deals.** The intent says a deal has an "expected or actual close date", and the monthly charts count deals by when they were won. **Proposal:** when a deal moves to Won or Lost, its close date becomes today. It can still be edited afterwards. Moving it back to an open stage leaves the date alone.
5. **Contact status doesn't follow deals.** **Proposal:** winning a deal doesn't make its main contact a customer. Status only changes when someone edits it.
6. **How the funnel counts value.** "How much value reaches each stage" needs a rule. **Proposal:** a deal counts at every stage up to the one it's at now, so a deal at Proposal counts at New, Qualified and Proposal. A Lost deal counts up to the last stage it reached before it was lost, which comes from its stage changes. Won deals count at every stage.
7. **Won and Lost columns grow forever.** Every deal ever won or lost sits on the board. That's fine at the sample data's size. **Proposal:** for the MVP, show them all, and leave limiting them to a later intent.
8. **"One command" assumes Node.js and uv are installed.** Someone non-technical still has to install those two, and then run `npm install` once. **Proposal:** `docs/STATUS.md` gives these as one-time setup steps, and `npm run dev` is the one command after that. `npm run dev` gets the Python packages by itself through uv.
9. **What "well under a second" means.** **Proposal:** every API call answers in under 200 ms, and every screen shows its data in under 1 second, measured on a laptop with the sample data. Moving a card on the pipeline updates the board at once, before the server replies. An end-to-end test checks these times.
10. **Upcoming follow-ups.** **Proposal:** "overdue" means due before today and not done. "Upcoming" means due today or later and not done. The dashboard shows overdue first, then upcoming, soonest first, up to 8 of each, with a link to see all.

## Requirements

Each requirement has an ID so the plan and the tests can refer to it.

### General

- **G1** Five sections, reached from a sidebar that's always visible: Dashboard (the landing page), Organizations, Contacts, Deals and Pipeline.
- **G2** Every change is saved to the database at once. It's still there after a browser refresh and after the app restarts.
- **G3** Money is always shown with its currency, in whole US dollars with thousands separators, such as `$48,200`. Charts with tight space may shorten it, such as `$48.2k`. Values are entered and stored in whole dollars.
- **G4** Dates are shown as `12 Nov 2026`. Times of activities are shown as `12 Nov 2026, 14:30`. Dates use the computer's own time zone.
- **G5** Labels and messages use plain business English with no exclamation marks.
- **G6** Speed as in concern 9.
- **G7** It works with no internet connection. Fonts are bundled with the app, not loaded from Google at runtime.

### Tables (Organizations, Contacts, Deals)

- **T1** Each table has a search box that filters rows as you type, matching any text column, ignoring case.
- **T2** Clicking a column heading sorts by it. Clicking again reverses the order. An arrow shows the sorted column and direction.
- **T3** An "Add" button opens a form for a new record. Each row has edit and delete actions. Clicking a row opens the record's page.
- **T4** Delete asks first, in a dialog that names the record and says what happens to the records linked to it, with counts. For example: "Delete Northwind Traders? Its 3 contacts and 2 deals will be kept, with no organization." Activities: "Its 5 activities will be kept, but won't show on any timeline."
- **T5** The form only requires the name of an organization or contact, and the name, stage and value of a deal. A missing required field shows a message next to the field, and the form doesn't save.

| Table | Columns |
|---|---|
| Organizations | Name, Industry, Website, Contacts (count), Open deals (count), Open value |
| Contacts | Name, Organization, Job title, Email, Phone, Status |
| Deals | Name, Organization, Main contact, Stage, Value, Probability, Close date |

- **T6** Contacts has a status filter: All, Lead, Qualified, Customer. It works together with the search.
- **T7** On Deals, a deal still open after its close date is late. Its close date shows in Raspberry with a "Late" label.

### Record pages

- **R1** An organization's page shows its details, its contacts and its deals, with edit and delete.
- **R2** A contact's page shows their details, a link to their organization, their deals, and their timeline.
- **R3** A deal's page shows its details (with links to its organization and main contact) and its timeline. A late deal shows the "Late" label.
- **R4** A timeline lists, newest first: activities logged on the record, stage changes, and for a contact, the activities and stage changes of the deals they're the main contact on. Each entry from a deal names the deal.
- **R5** From a contact's or deal's page you can log an activity: type (note, call or email), description, when it happened (defaults to now), and an optional follow-up date.
- **R6** Activities can be edited and deleted from the timeline. A follow-up can be marked done or not done there.

### Deals and stages

- **D1** Stages, in order: New, Qualified, Proposal, Negotiation, Won, Lost. The first four are open. Won and Lost are closed.
- **D2** Usual probabilities: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%.
- **D3** When a deal changes stage, by a drag or by editing it, its probability becomes the new stage's usual one. In the form, choosing a new stage fills in that probability, and it can be changed before saving. A probability set by hand stays until the stage changes again.
- **D4** Each change of stage writes an entry such as "Moved from Proposal to Negotiation" (concern 3).
- **D5** Moving to Won or Lost sets the close date to today (concern 4).
- **D6** A deal is late when it's open and its close date is before today. A deal with no close date is never late.
- **D7** Expected revenue of a deal is its value times its probability. Totals of expected revenue only count open deals.

### Pipeline

- **P1** One column per stage, in the order of D1. Each card shows the deal's name, organization, value, probability and close date. Late cards show the "Late" label.
- **P2** Dragging a card to another column changes its stage (D3 to D5). Dragging within a column changes its place. A card stays exactly where it's dropped, including after a refresh.
- **P3** Above the board: the total value and the expected revenue of all open deals. Each column's header shows its count, total value and expected revenue. All figures change as soon as a card moves.
- **P4** Each column has an "Add deal" button that opens the deal form with the stage already set. The new deal goes to the top of the column.
- **P5** Clicking a card opens the deal's page. Dragging can also be done with the keyboard.

### Dashboard

- **H1** Four figures across the top: open pipeline value, expected revenue, revenue won this month, and follow-ups overdue.
- **H2** A line chart of revenue won per month over the last 6 months, including this month.
- **H3** A bar chart of deals won per month over the same 6 months, with deals lost beside them.
- **H4** The pipeline: a bar per open stage showing its value and expected revenue.
- **H5** The funnel: value reaching each stage, as in concern 6, from New to Won.
- **H6** Follow-ups: overdue and upcoming (concern 10), each with its description, due date and the record it belongs to, linked. Each can be marked done from here.
- **H7** Recent activity: the 10 newest activities and stage changes, each linked to its record.
- **H8** Every figure matches the data and changes after any edit, such as a deal marked Won or a new follow-up, the next time the dashboard is shown.

### Sample data and reset

- **S1** A new database is filled with sample data: about 10 organizations across several industries, 25 contacts at every status, 20 deals at every stage, and activities. Deals include ones won and lost across the last 6 months, ones expected to close in the coming months, and a few late. Some follow-ups are due soon, and some are overdue.
- **S2** Sample dates are set relative to the day the data is created, so the dashboard always looks current. Sample deals also have stage-change entries, so the funnel and timelines look real.
- **S3** `npm run seed` resets the database to fresh sample data. It asks to type `yes` first, because it erases every change.

## Design

### Architecture

```
Browser ── React app (Vite, port 5173) ── /api ──> FastAPI (port 8000) ── SQLAlchemy Core ──> SQLite file
```

- **Frontend** in `frontend/`: React with TypeScript and Vite. In development, Vite passes `/api` to the backend, so the browser sees one address.
- **Backend** in `backend/`: FastAPI with Pydantic models, SQLAlchemy Core (no raw SQL), and Alembic for the database schema. The database file is `data/accountable.db` at the repo root, kept out of git. The `ACCOUNTABLE_DB` setting points elsewhere, which the tests use so they never touch your data.
- On start, the backend applies any new migrations, then fills the database with sample data if it's empty.
- SQLite runs with foreign keys turned on, so the links set to empty on delete are enforced by the database.

### Libraries

Chosen for being popular and well supported, as `docs/TECH_STACK.md` asks.

| Need | Library |
|---|---|
| Routing | React Router |
| Fetching and caching data | TanStack Query |
| Tables (sorting, filtering) | TanStack Table |
| Charts | Recharts |
| Drag and drop | dnd-kit (with keyboard support) |
| Forms and validation | React Hook Form with Zod |
| Dialogs, menus, selects | Radix UI primitives |
| Messages after saving | Sonner |
| Icons | Lucide |
| Fonts | Fontsource packages for Instrument Sans, Instrument Serif and JetBrains Mono |
| Running both servers | concurrently |
| Tests | Vitest with Testing Library, pytest with FastAPI's test client, Playwright Test |

### Data model

All tables have `id` (integer key), `created_at` and `updated_at`.

**organizations**: `name` (required), `website`, `industry`, `notes`.

**contacts**: `name` (required), `email`, `phone`, `job_title`, `organization_id` (nullable, set to empty when the organization is deleted), `status` (`lead`, `qualified` or `customer`, default `lead`).

**deals**: `name` (required), `organization_id` and `main_contact_id` (both nullable, set to empty on delete), `stage` (required, one of D1), `value` (required, whole dollars, 0 or more), `probability` (0 to 100), `close_date` (nullable date), `position` (integer, the card's place in its column; lower is higher up).

**activities**: `type` (`note`, `call`, `email` or `stage_change`), `description`, `occurred_at`, `contact_id` and `deal_id` (both nullable, set to empty on delete; at most one is set), `follow_up_date` (nullable date), `follow_up_done` (boolean), and for stage changes `from_stage` and `to_stage`.

An activity with neither `contact_id` nor `deal_id` is unlinked (concern 1).

### API

All under `/api`, JSON in and out. Errors use FastAPI's usual shape, and a missing record answers 404.

| Method and path | Purpose |
|---|---|
| `GET/POST /organizations` | List with contact and open deal counts, or create |
| `GET/PUT/DELETE /organizations/{id}` | One organization with its contacts and deals; update; delete |
| `GET /organizations/{id}/delete-impact` | Counts for the delete dialog |
| `GET/POST /contacts` | List (with organization name), or create |
| `GET/PUT/DELETE /contacts/{id}` | One contact with organization, deals and timeline; update; delete |
| `GET /contacts/{id}/delete-impact` | Counts for the delete dialog |
| `GET/POST /deals` | List (with names and a `late` flag), or create |
| `GET/PUT/DELETE /deals/{id}` | One deal with timeline; update (a stage change applies D3 to D5); delete |
| `GET /deals/{id}/delete-impact` | Counts for the delete dialog |
| `POST /deals/{id}/move` | Body `{stage, index}`: put the deal at that place in that column, renumber the column, apply D3 to D5 if the stage changed |
| `POST /activities` | Log an activity on a contact or deal |
| `PUT/DELETE /activities/{id}` | Edit or delete (not for stage changes) |
| `PATCH /activities/{id}/follow-up` | Body `{done}` |
| `GET /dashboard` | Every dashboard figure in one reply |
| `GET /stages` | Stages with their usual probabilities |

The lists return every row. At the MVP's size, the browser searches and sorts them at once with no round trip. Paging on the server is for a later intent.

### Screens

**Layout.** A fixed sidebar on the left, 232 px wide, on the page background: the Accountable name in Instrument Sans with a short Instrument Serif tagline beneath it, then the five sections with icons. The current section sits on a white rounded pill with its icon in Sea Green. The main area holds a page title, actions on the right of the title, and the content in white panels. It's designed for screens 1280 px wide and up, and still works down to 1024 px.

**Dashboard.** A row of four figure cards (H1), then a grid: the revenue line chart wide on the left with the follow-ups panel on the right; the won and lost bar chart, the pipeline by stage and the funnel in a row of three; recent activity across the bottom. The overdue figure card turns Raspberry when there are any.

**Tables.** A white panel holding the search box, any filter chips, the Add button (Sea Green with Midnight text) and the table. Rows are separated by spacing and a light zebra tint, without lines. Row actions appear as icon buttons at the end of each row.

**Record pages.** A header panel with the name, key facts as small labelled values and edit and delete buttons. Below it, two columns: linked records on the left, the timeline on the right with "Log activity" at its top.

**Pipeline.** Figures for open deals above the board, then six columns side by side that scroll sideways if needed. Each column is a rounded panel tinted lightly with its stage color, with a small solid stage-colored dot and the stage name, count and figures in its header. Cards are white with no outline and a soft shadow that grows while dragging.

**Forms** open in a dialog over the page. **Delete confirmations** are a dialog with the consequences (T4) and a Raspberry "Delete" button. **Saving** shows a short Sonner message, such as "Deal saved".

**Empty states** say what's missing and offer the next step, such as "No follow-ups due. Log an activity to add one."

### Look

From the brand skill.

**Fonts.** Instrument Sans for headings and body. Instrument Serif only for the tagline and the occasional accent. JetBrains Mono for every number, amount, percentage and date in tables, cards, figures and chart axes, with tabular figures so columns line up.

**Type sizes.** Page title 28 px semibold, panel title 16 px semibold, body 14 px, labels 12 px. Dashboard figures 32 px in JetBrains Mono.

**Surfaces.** Page `#F0F4F5`. Panels and cards white, radius 16 px for panels and 12 px for cards, no outline, a very soft shadow. No border on a single edge of a panel and no line across the top of the page. No gradient fills, except at most a faint one under the revenue line.

**Colors.**

| Use | Color |
|---|---|
| Text | Midnight `#073B4C`; secondary text Midnight at 65% |
| Primary buttons and highlights | Sea Green `#06D6A0` with Midnight text |
| Links and information | Cerulean `#118AB2` (text in a darker `#0B6E8F` so it's readable) |
| Late, overdue, delete | Raspberry `#EF476F` with white text; as text, a darker `#C4224B` |
| Sea Green as text | darker `#037A5B` |
| Marigold as text | darker `#8A5A00` |
| Coral as text | darker `#B5482A` |

**Stage colors**, used for the column dots and tints, stage badges, and chart series:

| Stage | Color |
|---|---|
| New | Sea Green |
| Qualified | Marigold |
| Proposal | Coral |
| Negotiation | Cerulean |
| Won | Midnight |
| Lost | Raspberry |

The four open stages take the brand's order for colors side by side. Won is Midnight, the strongest ink, and Lost is Raspberry, the alert color. Stage badges are pills tinted with the stage color, with the stage name in Midnight.

**Contact status badges**: Lead in Marigold, Qualified in Cerulean, Customer in Sea Green, each a tinted pill with Midnight text.

**Charts** follow the dataviz skill: no chart borders, light gridlines only on the value axis, labels in JetBrains Mono, a tooltip with exact amounts and currency, and the stage colors above. The revenue line is Sea Green, won bars are Sea Green and lost bars Raspberry.

**Tone.** Short labels such as "Add deal", "Log activity" and "Mark done". Messages say what happened: "Deal moved to Negotiation". No exclamation marks.

### Testing

- **Backend (pytest):** each endpoint, required fields, stage rules D3 to D6, the move endpoint's ordering, deletes setting links to empty, timelines (including a deal's activities on its main contact), every dashboard figure against known data, and the sample data covering every stage and status.
- **Frontend (Vitest):** money and date formatting, late and overdue rules, table search and sort, form validation, and the pipeline's totals updating on a move.
- **End to end (Playwright Test, installed Chrome):** start on the dashboard with sample data; add, search, sort, edit and delete each kind of record with the delete dialog's wording; filter contacts; drag a card between and within columns and check it after a refresh; log an activity with a follow-up and see it on both timelines and the dashboard; mark a deal Won and see the dashboard change; the speed limits in concern 9; no errors in the browser console on any screen.
- Tests use a database of their own, and `npm test` starts everything it needs.

### Commands

From the repo root, as in `docs/TECH_STACK.md`:

- `npm run dev` starts the backend and the frontend together.
- `npm test` runs every test and fails if any fails.
- `npm run seed` resets the database to sample data, after typing `yes`.
