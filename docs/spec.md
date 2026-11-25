# Spec: the Accountable MVP

This spec turns `docs/intent.md` into requirements and a design for building the MVP. It follows `docs/TECH_STACK.md` and the brand guidelines (`docs/BRAND.md`). Where the intent left a choice open, this spec made one and listed it under Decisions.

## Decisions

These started as concerns with proposed answers. All 12 proposals were agreed on 25 November 2026, and the rest of the spec uses them. The ones that change what the product does are also recorded in `docs/intent.md`.

1. **Unlinked activities (the open question in the intent).** When a contact or deal is deleted, its activities lose their link and leave every timeline.
   *Agreed:* they still show in the dashboard's recent activity, marked "No longer linked". An open follow-up among them still shows in the follow-ups list, with the same mark, until it is marked done or deleted. They can't be searched for or re-linked in the MVP.
2. **Close date when a deal is won or lost.** The dashboard counts deals won and revenue won by month, using the close date. If a deal is marked Won but keeps a close date three months away, it lands in the wrong month or outside the chart.
   *Agreed:* when a deal moves to Won or Lost and its close date is empty or in the future, the close date becomes today. A close date already in the past is kept. The user can still edit it.
3. **What "late" means.** *Agreed:* a deal is late when its stage is not Won or Lost and its close date is before today, in the computer's local time. A deal with no close date is never late.
4. **The sales funnel needs stage history.** "How much value reaches each stage" can't be told from current stages alone, because a lost deal no longer says how far it got.
   *Agreed:* a deal reaches its current stage and every open stage before it. A won deal reaches every open stage. A lost deal reaches the stage it was in just before Lost, found from its stage-change entries (or New if there are none). The funnel covers deals created in the last 6 months.
5. **Stage-change entries are not activities.** The intent's activity types are note, call and email, but stage changes also appear on timelines.
   *Agreed:* stage changes are stored as their own kind of entry. They can't be edited or deleted by hand. They show on the deal's timeline, on its main contact's timeline and in the dashboard's recent activity. When a deal is deleted, its stage-change entries are deleted with it, because "Moved from Proposal to Negotiation" means nothing without the deal.
6. **Changing stage and probability in the same save.** *Agreed:* if the edit form changes the stage and the probability is left as it was, the deal takes the new stage's usual probability. If the user also typed a probability, that one is kept.
7. **A deal's main contact at another organization.** The intent allows a deal's main contact to belong to a different organization than the deal.
   *Agreed:* allowed. In the deal form, once an organization is picked, its contacts are listed first, but any contact can be chosen.
8. **Brand colors for six stages.** The brand gives five colors for things side by side, and there are six stages.
   *Agreed:* New is Cerulean, Qualified is Marigold, Proposal is Coral, Negotiation is Midnight, Won is Sea Green and Lost is Raspberry. Late deals use Raspberry too, as an alert, which Lost shares. The charts use the brand order: Sea Green, Marigold, Coral, Cerulean, Raspberry.
9. **"Money is always shown with its currency."** *Agreed:* full amounts are shown as `$48,500 USD` in tables, cards and forms. Large figures on dashboard tiles and chart axes are shortened to `$1.2M USD` and `$40K`, with the axis title saying USD. Values are whole dollars.
10. **What "one command, no internet" needs.** Node.js and uv must already be installed, and the first `npm install` needs the internet to download packages. After that, Accountable runs offline.
    *Agreed:* `docs/STATUS.md` gives a short setup for a non-technical person: install Node.js and uv, run `npm install` once, then `npm run dev`. Fonts are bundled with the app (from `@fontsource` packages) instead of loaded from Google Fonts, so nothing is fetched at run time.
11. **Search and sort happen in the browser.** With about 20 to 50 rows a table, the backend sends each table's records in full, and the browser searches and sorts them instantly. This won't hold for tens of thousands of rows, which is fine for one salesperson but will need server-side paging when the team joins.
12. **Sample data dates.** *Agreed:* the seed builds its dates relative to the day it runs, so "6 months of history", "due soon" and "overdue" are true right after a seed. As days pass without a reseed, the data simply ages, as real data would.

## Requirements

Requirement numbers are used by the tests. "Must" items are needed for the MVP to be done.

### General

- **G1.** `npm run dev` starts the backend and frontend together and prints the address to open. Opening it lands on the dashboard.
- **G2.** `npm run seed` resets the database to the sample data. `npm test` runs every unit and end-to-end test and fails if any fails.
- **G3.** Every change is saved to the SQLite database at once. A browser refresh or an app restart shows every change made before.
- **G4.** Works offline once installed. Runs on Mac, Linux and Windows.
- **G5.** Light mode, laid out for screens 1280 px wide and up. Follows the brand.
- **G6.** Every screen and action responds in well under a second on a normal laptop. Drag-and-drop and saves update the screen at once, before the server replies.
- **G7.** No errors in the browser console on any screen or action.
- **G8.** The backend only listens on the local computer (`127.0.0.1`).

### Tables (Organizations, Contacts, Deals)

- **T1.** Each table has a search box that filters rows as you type, matching any shown text column, ignoring case.
- **T2.** Clicking a column heading sorts by it; clicking again reverses. Text sorts A to Z, numbers and dates low to high, then reversed.
- **T3.** A "New ..." button opens a form to add a record. Each row has Edit and Delete actions. Clicking the row (outside the actions) opens the record's page.
- **T4.** Delete asks first, in a dialog naming the record and saying what happens to linked records (see D1 to D3), with a count of each.
- **T5.** An empty search result says "No matches" and offers to clear the search.

### Deletes

- **D1.** Deleting an organization keeps its contacts and deals, with no organization.
- **D2.** Deleting a contact keeps the deals it was the main contact on, with no main contact.
- **D3.** Deleting a contact or deal keeps its activities, with no link (see Decision 1). Deleting a deal deletes its stage-change entries (Decision 5).

### Required fields and validation

- **V1.** Required: organization name; contact name; deal name, stage and value. Everything else is optional.
- **V2.** Deal value is a whole number of dollars, 0 or more. Probability is a whole number from 0 to 100.
- **V3.** Email, when given, must look like an email address. Website, when given, is stored as typed and shown as a link (adding `https://` if missing).
- **V4.** A form with errors shows each one next to its field and doesn't save.

### Organizations

- **O1.** Table columns: Name, Industry, Website, Contacts (count), Open deals (count), Open value.
- **O2.** The organization page shows its details and notes, its contacts and its deals, each as a short list that links to the record. Contacts and deals can be added from here, with the organization filled in.

### Contacts

- **C1.** Table columns: Name, Organization, Job title, Email, Phone, Status.
- **C2.** A status filter above the table: All, Lead, Qualified, Customer, with a count on each. It combines with the search box.
- **C3.** The contact page shows their details, their organization (a link), the deals they are main contact on, and a timeline.
- **C4.** The contact's timeline holds activities logged on the contact, activities logged on any deal they are main contact on, and those deals' stage-change entries. Newest first. Entries from a deal say which deal.

### Deals

- **E1.** Table columns: Name, Organization, Main contact, Stage, Value, Probability, Expected revenue, Close date.
- **E2.** A late deal (Decision 3) stands out: a Raspberry "Late" badge by its close date in the table, and the same on its pipeline card.
- **E3.** The deal page shows its details, linked organization and main contact, and its timeline (its own activities and stage changes, newest first). The stage can be changed from the page.
- **E4.** Probability follows the stage: a deal takes its new stage's usual probability when its stage changes (New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%). A probability set by hand is kept until the stage changes (Decision 6). A new deal starts with its stage's usual probability unless one is typed.
- **E5.** Expected revenue = value × probability ÷ 100.
- **E6.** Every change of stage, from any screen, records a stage-change entry, "Moved from Proposal to Negotiation", with the time.
- **E7.** Moving to Won or Lost sets the close date as in Decision 2.

### Pipeline

- **P1.** One column per stage, in order: New, Qualified, Proposal, Negotiation, Won, Lost.
- **P2.** Each card shows the deal name, organization, value, probability, close date and a Late badge when late. Clicking a card opens the deal.
- **P3.** Dragging a card to another column changes the deal's stage (with E4, E6, E7). Dragging within a column, or dropping at any point in another column, puts it at exactly that place. The place is kept after refresh and restart.
- **P4.** The board header shows the total value and expected revenue of open deals (not Won or Lost). Each column header shows its deal count, total value and expected revenue. All of these change the moment a card moves.
- **P5.** Each column has a "+" button (labelled "Add a deal at Proposal" for screen readers) that opens the new deal form with that stage set. The new deal goes to the top of the column.
- **P6.** Cards can also be moved with the keyboard (provided by the drag-and-drop library).
- **P7.** A deal whose stage changes from a form or the deal page goes to the top of its new column.

### Activities

- **A1.** From a contact or deal page, "Log activity" opens a form: type (note, call or email), description, when it happened (defaults to now), and an optional follow-up date.
- **A2.** Activities on a timeline can be edited and deleted (delete asks first). A follow-up can be marked done or not done from the timeline and from the dashboard.
- **A3.** An activity logged on a deal also shows on its main contact's timeline (C4).
- **A4.** Timelines are newest first, by when it happened. Each entry shows its type icon, description, date and, if any, its follow-up date and whether it's done.

### Dashboard

- **H1.** Figures: open pipeline value, expected revenue of open deals, revenue won this month, deals won this month, and win rate over the last 6 months (won ÷ (won + lost), by close date).
- **H2.** A line chart of revenue won per month for the last 6 months, this month included.
- **H3.** A bar chart of deals won and deals lost per month for the same 6 months.
- **H4.** A visual of the pipeline: a top-down funnel of value reaching each open stage and Won (Decision 4), drawn as described under Dashboard below.
- **H5.** Recent activity: the latest 10 activities and stage changes, each linking to its contact or deal (or marked "No longer linked").
- **H6.** Follow-ups: every follow-up not done, overdue first (date before today), then upcoming, soonest first. Overdue ones are marked in Raspberry. Each can be marked done from here, which removes it from the list.
- **H7.** All figures are computed from the current data on each visit, so a deal marked Won or a new follow-up shows at once.

### Sample data

- **S1.** About 10 organizations across at least 5 industries; about 25 contacts across all three statuses; about 20 deals across all six stages, including won and lost deals spread over the past 6 months, open deals closing in the coming months, and at least 3 late deals.
- **S2.** About 60 activities of all three types, with stage-change history for deals past New, at least 3 follow-ups due in the next week and at least 3 overdue.
- **S3.** A few contacts and deals have no organization, to show that's allowed.
- **S4.** The seed fills a new database automatically when the backend starts and finds no database file. `npm run seed` wipes and refills it.

## Design

### Architecture

```
Browser ── React app (Vite, port 5173) ──/api──▶ FastAPI (uvicorn, 127.0.0.1:8000) ──▶ SQLite file
```

- In development, Vite proxies `/api` to the backend, so the browser sees one address: `http://localhost:5173`.
- `npm run dev` uses `concurrently` to run `uv run uvicorn ...` and `npm run dev -w frontend`.
- The database file is `backend/data/accountable.db` (git-ignored). Tests set `ACCOUNTABLE_DB` to a temporary file, so they never touch it.

### Repository layout

Code is grouped by business area, not by kind of code. Everything for the MVP lives in a `crm` area; what every area needs lives in `core` (backend) or `shared` (frontend). When ERP arrives, it becomes a new area beside `crm`, without reshaping what's there. There are no extra layers: in the backend, each area module holds its own routes and queries, and is split only when it grows too big.

```
package.json              npm scripts and the frontend workspace
pyproject.toml, uv.lock   Python project; declares backend/accountable as the package,
                          so uvicorn and pytest work from the repo root on every OS
backend/
  accountable/
    main.py               create_app(): builds the FastAPI app and includes each area's router
    core/                 shared by every area, nothing CRM-specific
      config.py           database path (ACCOUNTABLE_DB), host 127.0.0.1, port
      db.py               engine, the one MetaData, foreign keys on, get_conn dependency
      clock.py            local "today" and "now", so tests can fix the date
    crm/
      tables.py           organizations, contacts, deals, activities
      schemas.py          Pydantic request and reply models for the CRM
      organizations.py    routes and queries, including delete and delete-impact
      contacts.py         routes and queries, including delete and delete-impact
      deals.py            routes and queries, including delete and delete-impact
      pipeline.py         stages, usual probabilities, stage rules (E4, E6, E7), move and renumber
      activities.py       routes, queries and timelines
      dashboard.py        dashboard figures and the funnel
      seed.py             sample data, run by `npm run seed`
  tests/
    core/                 pytest, mirroring the package
    crm/
frontend/
  src/
    main.tsx, App.tsx     entry, router, Query provider, toasts
    shared/
      api/client.ts       typed fetch and error handling
      ui/                 TopBar, PageBand, Panel, DataTable, ConfirmDelete, FormDialog,
                          badges, Money, EmptyState, ServerDown
      lib/                money and date formatting, stages (names, colors, probabilities)
      styles/             tokens.css (brand colors, fonts, spacing), global.css
    features/             one folder per area: its pages, query hooks (api.ts) and forms
      organizations/
      contacts/
      deals/
      activities/         timeline and activity form, used by contact and deal pages
      pipeline/           board, columns, cards, stage bar, reorder logic
      dashboard/          hero figures, charts, funnel, follow-ups, recent activity
e2e/                      Playwright tests
```

Unit tests sit next to the code they test in the frontend (`*.test.ts(x)`) and mirror the package in `backend/tests/`.

### Libraries

| Need | Library |
|---|---|
| Routing | React Router |
| Server data, caching, instant updates | TanStack Query |
| Tables (search, sort) | TanStack Table |
| Charts | Recharts |
| Drag-and-drop pipeline | dnd-kit (`@dnd-kit/core`, `@dnd-kit/sortable`) |
| Forms and validation | React Hook Form with Zod |
| Dialogs, menus, select, popovers | Radix UI primitives |
| Icons | Lucide |
| Toasts ("Deal saved") | Sonner |
| Fonts, bundled | `@fontsource-variable/instrument-sans`, `@fontsource/instrument-serif`, `@fontsource-variable/jetbrains-mono` |
| Running backend and frontend together | concurrently |
| Backend | FastAPI, Pydantic, SQLAlchemy Core, uvicorn |
| Tests | Vitest with Testing Library, pytest with FastAPI's TestClient, Playwright Test |

### Data model

All tables have an integer `id` and `created_at` and `updated_at` timestamps (UTC). Dates without a time (close date, follow-up date) are stored as `YYYY-MM-DD`.

**organizations**

| Column | Type | Notes |
|---|---|---|
| name | text | required |
| website | text | |
| industry | text | |
| notes | text | |

**contacts**

| Column | Type | Notes |
|---|---|---|
| name | text | required |
| email, phone, job_title | text | |
| organization_id | int → organizations | `ON DELETE SET NULL` |
| status | text | `lead`, `qualified` or `customer`; defaults to `lead` |

**deals**

| Column | Type | Notes |
|---|---|---|
| name | text | required |
| organization_id | int → organizations | `ON DELETE SET NULL` |
| contact_id | int → contacts | main contact, `ON DELETE SET NULL` |
| stage | text | `new`, `qualified`, `proposal`, `negotiation`, `won`, `lost`; required |
| value | int | whole US dollars, required, ≥ 0 |
| probability | int | 0 to 100 |
| close_date | date | expected or actual |
| position | int | order within its stage column, 0 at the top |

**activities**

| Column | Type | Notes |
|---|---|---|
| kind | text | `note`, `call`, `email` or `stage_change` |
| contact_id | int → contacts | `ON DELETE SET NULL` |
| deal_id | int → deals | `ON DELETE SET NULL`, except stage changes, which are deleted with the deal |
| description | text | for a stage change, generated: "Moved from Proposal to Negotiation" |
| from_stage, to_stage | text | stage changes only |
| occurred_at | datetime | when it happened |
| follow_up_date | date | optional; not for stage changes |
| follow_up_done | bool | defaults to false |

An activity is linked to a contact or a deal, not both. Stage changes live in the same table as activities so timelines and recent activity come from one query, but they can't be edited or deleted through the API. SQLite foreign keys are switched on for every connection.

### API

JSON over `/api`. Replies use the field names above. Errors use FastAPI's standard shape with status 404 or 422.

| Method and path | Does |
|---|---|
| `GET /api/organizations` | all, with contact count, open deal count, open value |
| `POST /api/organizations` · `GET/PATCH/DELETE /api/organizations/{id}` | create, read (with contacts and deals), update, delete |
| `GET /api/organizations/{id}/delete-impact` | counts of linked contacts and deals, for the delete dialog |
| `GET /api/contacts` | all, with organization name |
| `POST /api/contacts` · `GET/PATCH/DELETE /api/contacts/{id}` | as above; read includes organization, deals and timeline |
| `GET /api/contacts/{id}/delete-impact` | counts of deals and activities |
| `GET /api/deals` | all, with organization and contact names, expected revenue, late flag |
| `POST /api/deals` · `GET/PATCH/DELETE /api/deals/{id}` | as above; read includes timeline. PATCH applies E4, E6, E7 |
| `GET /api/deals/{id}/delete-impact` | count of activities |
| `POST /api/deals/{id}/move` | body `{stage, index}`: puts the deal at `index` in `stage`'s column and renumbers both columns in one transaction; applies E4, E6, E7 when the stage changes |
| `POST /api/activities` · `PATCH/DELETE /api/activities/{id}` | create, update, delete (refused for stage changes) |
| `GET /api/dashboard` | every dashboard figure in one reply, computed with the server's local date |

The stage rules (E4, E6, E7) live in one place, `crm/pipeline.py`, used by both PATCH and move, so every path behaves the same. Expected revenue and the late flag are computed in the backend and returned, so the tables, pipeline and dashboard agree.

### Instant updates

TanStack Query holds each list. On a pipeline drop, the board reorders its cards and recomputes totals in the browser at once (an optimistic update), then calls `move`. If the call fails, the board goes back and a toast says "Couldn't move the deal. Try again." After any change, the related queries (deals, the record's page, dashboard) are refreshed.

### Screens and look

**Design direction (chosen 25 November 2026).** Three directions were mocked up in `docs/mockups/` (A Classic, B Midnight header, C Rail). The chosen direction is B's shell and dashboard, with C's kanban board style and a new top-down funnel. Mockup D shows it and is the visual reference for building: `docs/mockups/d-final-dashboard.html` and `docs/mockups/d-final-pipeline.html`, each with a screenshot beside it. Where this section and mockup D differ, this section wins.

**Shell.** A Midnight (`#073B4C`) top bar across the page, holding the Accountable mark and wordmark on the left, then links to Dashboard, Organizations, Contacts, Deals and Pipeline, each with a Lucide icon and Sea Mist text. The current page's link is a Sea Green pill with Midnight text. On the right, a quiet "All changes saved" note. Under the bar, each page has a Midnight band holding its title and key figures, and the first row of white panels overlaps the band's lower edge. The rest of the page is `#F0F4F5`. Content sits in white panels rounded at 18 px, with no outline and a soft shadow. No single-edge borders, no top-of-page rule, no gradient fills except the light area under the revenue line.

**Type.** Instrument Sans for headings and text (page titles 28 px semibold, body 14 px). JetBrains Mono for money, percentages, dates in tables and record ids, with tabular figures so columns line up. Instrument Serif only for the dashboard's greeting line, for example "Tuesday, 25 November".

**Color.** Midnight `#073B4C` for text. Sea Green for the main action button (Midnight text). Cerulean for links and information. Raspberry for Late, Overdue and delete buttons (white text). Small Sea Green or Marigold text is darkened (for example `#048A67` and `#B07A00`) to stay readable. Stage badges are filled pills in the stage colors from Decision 8. Contact statuses: Lead in Cerulean, Qualified in Marigold, Customer in Sea Green.

**Tables.** Header row with sort arrows, rows 44 px high, a soft row hover, actions (pencil and bin icons) on the right. Search box and "New ..." button above, in the same panel.

**Forms.** Open in a dialog over the page. Labels above fields, required fields marked, "Save" and "Cancel". Organization and contact fields are searchable selects.

**Record pages.** A header with the name, key facts and Edit and Delete buttons. Below, two columns: details and linked records on the left, the timeline on the right with "Log activity" at its top. Timeline entries have a colored icon per type (note, call, email, stage change) on a vertical line.

**Pipeline** (mockup C's board in mockup B's shell).
- Midnight band: the title "Pipeline", a line of open totals in mono ("$350,500 USD open · $177,500 USD expected · 9 open deals, 3 late", with expected revenue in Sea Green), the search box and the "New deal" button. Under them, a stage bar splits open value across New, Qualified, Proposal and Negotiation, each segment sized by its value and showing its value and share. These figures change the moment a card moves (P4).
- Board, on the light page below the band: six columns side by side with no column background, scrolling sideways if needed. Each column header has a small square in the stage color, the stage name and count, a "+" button that adds a deal at that stage (P5), then the column's total value and expected revenue (Won and Lost show "Last 6 months" instead of expected).
- Cards are white, rounded at 12 px: a small square with the organization's initials in the stage color, the deal name and organization, the value in mono with the probability, a thin probability bar in the stage color, and "Close 12 Dec 2026". A late card has a pale Raspberry fill, its close date in Raspberry and a "Late" badge. Won and Lost cards are slightly faded.
- While dragging, the card lifts and tilts slightly with a deeper shadow, its old place fades, the column under it turns pale Sea Green, and a Sea Green slot opens where it will land.

**Dashboard** (mockup B).
- Midnight band: the greeting in Instrument Serif ("Wednesday, 25 November"), a plain one-line summary under it ("3 follow-ups are overdue and 3 deals are past their close date."), and on the right three large mono figures: open pipeline, expected revenue (in Sea Green) and revenue won this month, each with a short note under it (open deal count; "Value × probability"; deals won this month and last month's revenue).
- First row: the revenue won line chart (Sea Green line, light area fill, last point marked with its value), with a strip under it giving each month's revenue and deals won; beside it, the follow-ups panel (H6). Each follow-up has a small calendar tile with the day and month, the task, who or what it's for, and a round checkbox to mark it done. Overdue ones come first, with a pale Raspberry fill, a Raspberry calendar tile and "7 days overdue" in Raspberry.
- Second row, three panels:
  - **Sales funnel** (H4), the widest of the three. A top-down funnel: an open elliptical rim at the top, as if looking into it, then one curved slice per stage (New, Qualified, Proposal, Negotiation, Won) in the stage colors, narrowing by the value that reaches each stage, ending in a short spout under Won. A white seam separates the slices, and a soft flat highlight on the left side gives depth. Each slice shows its value in short form. To the right, a dotted leader line from each slice leads to its label: stage name, full value with USD, deal count and the share carried on from the stage before ("91% carried on"). Drawn as SVG from the dashboard data.
  - **Won and lost:** the bar chart of deals won (Sea Green) and lost (Raspberry) per month, with the win rate under it as a ring and "7 won, 4 lost in 6 months".
  - **Recent activity** (H5): a vertical timeline with a colored dot per type (call Sea Green, note Marigold, email Cerulean, stage change Midnight), the description, a link to the contact or deal (or "No longer linked" in italics) and the time.

**Empty and error states.** Empty lists say what's missing and offer the add button ("No deals yet. Add a deal."). If the backend can't be reached, a panel says "Can't reach Accountable's server. Is `npm run dev` still running?"

**Tone.** Short plain labels: "New deal", "Log activity", "Delete contact?". Delete dialog example: "Delete Acme Ltd? Its 4 contacts and 3 deals will be kept, with no organization." Money always with USD (Decision 9).

### Testing

- **Backend (pytest):** every endpoint; the stage rules (probability, stage-change entries, close date on Won and Lost); move renumbering within and across columns; delete effects D1 to D3; dashboard figures against a small known data set; seed meets S1 to S3.
- **Frontend (Vitest):** money and date formatting, late flag display, column and board totals after a simulated move, form validation.
- **End to end (Playwright, installed Chrome):** starts the app on a test database seeded fresh, then walks success criteria 1 to 6: dashboard loads with data; add, search, sort, edit and delete in each table with the delete dialog; contact status filter; drag a card across and within columns, check totals, refresh and check it stayed; add a deal from a column; log an activity with a follow-up and see it on the timeline and dashboard; mark it done; mark a deal Won and see the dashboard change. Each test fails on any console error.
- **By hand, before calling it done:** the walk-through in success criterion 9, checking each screen by eye against this spec and the brand.

### Build order

1. Repo setup: npm workspace, uv project, `npm run dev`, `npm test`, `npm run seed` wired up with a placeholder page.
2. Backend: tables, seed, CRUD endpoints, stage rules, move, dashboard, with pytest.
3. Frontend shell, brand tokens, fonts, and the shared table, dialog and form pieces.
4. Organizations, Contacts and Deals tables and record pages, with timelines and activities.
5. Pipeline board.
6. Dashboard.
7. End-to-end tests, the hand walk-through, fixes, and `docs/STATUS.md` with how to run it.
