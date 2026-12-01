# Spec: Accountable

This spec describes Accountable as it stands today: the whole product, what it does and how it's built. It is the authority on how Accountable behaves. It follows `docs/TECH_STACK.md` and the brand guidelines (`docs/BRAND.md`).

Every change to the product updates this spec in the same branch, so the spec always matches the code. Each change's own intent and plan live in `docs/changes/<branch name>/`; they record why and how that change was made, and once the change is merged, this spec is what counts.

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## The product

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it is a complete sales CRM for one person, running on their own computer: a private Salesforce that does the everyday CRM essentials really well. It is sharp, modern and professional, and a pleasure to use.

### Users and systems

- One salesperson, using Accountable on their own computer every day. The rest of the sales team joins later.
- No other systems are involved.

### Five sections

- **Dashboard**, the landing page: how sales are going at a glance. Deals won and revenue won month by month, the open pipeline and its expected revenue, a sales funnel showing how much value reaches each stage, recent activity, and the follow-ups that are coming up or overdue.
- **Organizations**: the companies we do business with. Open one to see its contacts and deals.
- **Contacts**: the people we deal with, including leads and customers, with a filter by status. Open one to see their organization and a timeline of everything that has happened with them.
- **Deals**: the potential sales, with each one's stage, value and close date. Open one to see its details and its timeline. Late deals stand out.
- **Pipeline**: the deals as cards on a board, one column per stage, moved by drag and drop.

### Four kinds of record

- **Organization**: a company we do business with. Name, website, industry and notes. An organization has many contacts and many deals.
- **Contact**: a person we deal with. Name, email, phone, job title, the organization they belong to, and a status (lead, qualified or customer). A lead is a contact with the lead status, so there's no separate list of leads.
- **Deal**: a potential sale. Name, the organization and the main contact it is with, its stage (New, Qualified, Proposal, Negotiation, Won or Lost), its value in whole US dollars, its probability of close, and its expected or actual close date. The main contact may belong to a different organization than the deal.
- **Activity**: something that happened, or needs to happen, with a contact or deal. Type (note, call or email), the contact or deal it relates to, a description and when it happened, and optionally a follow-up date and whether it's done. Stage changes are recorded alongside activities as their own kind of entry (Decision 5).

### Constraints

- The technology in `docs/TECH_STACK.md`.
- Runs locally with one documented command on Mac, Linux and Windows, with no internet connection needed to use it. Node.js and uv are installed first, and `npm install` runs once with internet; after that it works offline, with its fonts bundled.
- Every change is kept: it's still there after a browser refresh and after a restart.
- One documented command resets the data to the sample data.
- Light mode by default, with a dark mode the user can switch to (Decision 13). Designed for a laptop or desktop screen. The brand guidelines take priority over any general design guidance.

### Not in Accountable yet

- Sign-in, user accounts, several people sharing the same data, or a record of who did what.
- Access from anywhere other than the computer it runs on.
- A layout for phones.
- Following the device's own light or dark setting: the mode changes only when the user clicks the toggle.
- AI features; email, calendar or phone integrations.
- Currencies other than US dollars.
- Reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data.
- Finding and re-linking activities left unlinked by a delete.
- Server-side paging: searching and sorting run in the browser (Decision 11).
- Database migrations: tables are created from the code, so a change to them needs `npm run seed`, which wipes the data.

## Decisions

These are the product rules behind the requirements. The code refers to them by number.

1. **Unlinked activities.** When a contact or deal is deleted, its activities lose their link and leave every timeline. They still show in the dashboard's recent activity, marked "No longer linked". An open follow-up among them still shows in the follow-ups list, with the same mark, until it is marked done or deleted. They can't be searched for or re-linked.
2. **Close date when a deal is won or lost.** The dashboard counts deals won and revenue won by month, using the close date. When a deal moves to Won or Lost and its close date is empty or in the future, the close date becomes today. A close date already in the past is kept. The user can still edit it.
3. **What "late" means.** A deal is late when its stage is not Won or Lost and its close date is before today, in the computer's local time. A deal with no close date is never late.
4. **The sales funnel uses stage history.** A deal reaches its current stage and every open stage before it. A won deal reaches every open stage. A lost deal reaches the stage it was in just before Lost, found from its stage-change entries (or New if there are none). The funnel covers deals created in the last 6 months.
5. **Stage-change entries are not activities.** Stage changes are stored as their own kind of entry. They can't be edited or deleted by hand. They show on the deal's timeline, on its main contact's timeline and in the dashboard's recent activity. When a deal is deleted, its stage-change entries are deleted with it, because "Moved from Proposal to Negotiation" means nothing without the deal.
6. **Changing stage and probability in the same save.** If the edit form changes the stage and no probability is typed, the deal takes the new stage's usual probability. If the user typed a probability in the same save, that one is kept, even if it equals the stored one.
7. **A deal's main contact at another organization.** Allowed. In the deal form, once an organization is picked, its contacts are listed first, but any contact can be chosen.
8. **Brand colors for six stages.** New is Cerulean, Qualified is Marigold, Proposal is Coral, Negotiation is Midnight, Won is Sea Green and Lost is Raspberry. Late deals use Raspberry too, as an alert, which Lost shares. The charts use the brand order: Sea Green, Marigold, Coral, Cerulean, Raspberry.
9. **Money is always shown with its currency.** Full amounts are shown as `$48,500 USD` in tables, cards and forms. Large figures on dashboard tiles and chart axes are shortened to `$1.2M USD` and `$40K`, with the axis title saying USD. Values are whole dollars.
10. **One command, no internet.** Node.js and uv must already be installed, and the first `npm install` needs the internet. After that, Accountable runs offline. `docs/STATUS.md` gives a short setup for a non-technical person: install Node.js and uv, run `npm install` once, then `npm run dev`. Fonts are bundled with the app (from `@fontsource` packages) instead of loaded from Google Fonts, so nothing is fetched at run time.
11. **Search and sort happen in the browser.** The backend sends each table's records in full, and the browser searches and sorts them instantly. This suits one salesperson's data (about 20 to 50 rows a table) but will need server-side paging when the team joins.
12. **Sample data dates.** The seed builds its dates relative to the day it runs, so "6 months of history", "due soon" and "overdue" are true right after a seed. As days pass without a reseed, the data ages, as real data would.
13. **Dark mode is a choice kept in the browser.** Light mode is the default. The user switches with a toggle in the top bar, and the choice is saved in the browser's localStorage, not in the database, because it's a setting for that screen rather than business data. So it's kept after a refresh and a restart, but not if the browser's site data is cleared, and a different browser starts in light mode. The device's own dark setting is ignored.

## Requirements

Requirement numbers are used by the tests.

### General

- **G1.** `npm run dev` starts the backend and frontend together and prints the address to open. Opening it lands on the dashboard.
- **G2.** `npm run seed` resets the database to the sample data. `npm test` runs every unit and end-to-end test and fails if any fails.
- **G3.** Every change is saved to the SQLite database at once. A browser refresh or an app restart shows every change made before.
- **G4.** Works offline once installed. Runs on Mac, Linux and Windows.
- **G5.** Light mode by default, with a dark mode (G9). Laid out for screens 1280 px wide and up. Follows the brand. Text meets the contrast rule under Color.
- **G6.** Every screen and action responds in well under a second on a normal laptop. Drag-and-drop and saves update the screen at once, before the server replies.
- **G7.** No errors in the browser console on any screen or action.
- **G8.** The backend only listens on the local computer (`127.0.0.1`), and only answers requests addressed to `127.0.0.1` or `localhost`; any other Host header gets a 400, which blocks DNS-rebinding pages.
- **G9.** Every page has a light/dark toggle at the right of the top bar. Clicking it switches the whole app at once, with no reload: every section, plus charts, the funnel, dialogs, menus, toasts and the server-down message. The choice is remembered (Decision 13). On load, the saved mode is applied before the page first draws, so a dark-mode user never sees a flash of light. If nothing is saved, the saved value isn't recognised or the browser's storage can't be used, the app opens in light mode.

### Tables (Organizations, Contacts, Deals)

- **T1.** Each table has a search box that filters rows as you type, matching any shown text column, ignoring case.
- **T2.** Clicking a column heading sorts by it; clicking again reverses. Text sorts A to Z, numbers and dates low to high, then reversed.
- **T3.** A "New ..." button opens a form to add a record. Each row has Edit and Delete actions. Clicking the row (outside the actions) opens the record's page.
- **T4.** Delete asks first, in a dialog naming the record and saying what happens to linked records (see D1 to D3), with a count of each.
- **T5.** An empty search result says "No matches" and offers to clear the search.

### Deletes

- **D1.** Deleting an organization keeps its contacts and deals, with no organization.
- **D2.** Deleting a contact keeps the deals it was the main contact on, with no main contact.
- **D3.** Deleting a contact or deal keeps its activities, with no link (Decision 1). Deleting a deal deletes its stage-change entries (Decision 5).

### Required fields and validation

- **V1.** Required: organization name; contact name; deal name, stage and value. Everything else is optional, so a contact or deal can exist without an organization.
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

- **P1.** One column per stage, in order: New, Qualified, Proposal, Negotiation, Won, Lost. Won and Lost hold only deals closed in the last 6 months, so their count, total and cards agree with their "Last 6 months" label.
- **P2.** Each card shows the deal name, organization, value, probability, close date and a Late badge when late. Clicking a card opens the deal.
- **P3.** Dragging a card to another column changes the deal's stage (with E4, E6, E7). Dragging within a column, or dropping at any point in another column, puts it at exactly that place. The place is kept after refresh and restart.
- **P4.** The board header shows the total value and expected revenue of open deals (not Won or Lost). Each column header shows its deal count, total value and expected revenue. All of these change the moment a card moves. The search box filters every column.
- **P5.** Each column has a "+" button (labelled "Add a deal at Proposal" for screen readers) that opens the new deal form with that stage set. The new deal goes to the top of the column.
- **P6.** Cards can also be moved with the keyboard: Space picks a card up, Left and Right move it to the top of the next column, Up and Down swap it with the neighbouring card, and Space drops it. Enter opens the card's deal, as a click does.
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
- **S4.** The seed fills a new database automatically when the backend starts and finds no database file. That first seed writes to a temporary file and moves it into place only when it's done, so a failed seed never leaves a half-filled database. `npm run seed` wipes and refills it.

## Design

### Architecture

```
Browser ── React app (Vite, port 5173) ──/api──▶ FastAPI (uvicorn, 127.0.0.1:8000) ──▶ SQLite file
```

- In development, Vite proxies `/api` to the backend, so the browser sees one address: `http://localhost:5173`.
- `npm run dev` uses `concurrently` to run `uv run python -m accountable` (which starts uvicorn on 127.0.0.1) and `npm run dev -w frontend`.
- The database file is `backend/data/accountable.db` (git-ignored). Tests set `ACCOUNTABLE_DB` to their own file, so they never touch it. The end-to-end tests start their own backend and frontend on other ports.

### Repository layout

Code is grouped by business area, not by kind of code. Everything for the CRM lives in a `crm` area; what every area needs lives in `core` (backend) or `shared` (frontend). When ERP arrives, it becomes a new area beside `crm`, without reshaping what's there. There are no extra layers: in the backend, each area module holds its own routes and queries, and is split only when it grows too big.

```
package.json              npm scripts and the frontend workspace
scripts/                  check.mjs runs every check; gitleaks.mjs fetches and runs gitleaks
lefthook.yml              git pre-commit hook: format staged files, lint, types, gitleaks
.github/workflows/ci.yml  CI on every push: gitleaks first, then npm run check
.claude/hooks/            Claude Code hooks: check:quick on stop, .env protection
eslint.config.mjs, .prettierrc.json, .gitleaks.toml   lint, format and secret-scan settings
pyproject.toml, uv.lock   Python project; declares backend/accountable as the package,
                          so uvicorn and pytest work from the repo root on every OS
playwright.config.ts      end-to-end setup: its own ports and database
backend/
  accountable/
    __main__.py           starts the server on 127.0.0.1
    main.py               create_app(): builds the FastAPI app, the Host check, and each area's router
    core/                 shared by every area, nothing CRM-specific
      config.py           database path (ACCOUNTABLE_DB), host 127.0.0.1, port, allowed hosts
      db.py               engine, the one MetaData, foreign keys on, the Conn dependency
      clock.py            local "today" and "now", so tests can fix the date
      errors.py           shared error helpers
    crm/
      tables.py           organizations, contacts, deals, activities
      schemas.py          Pydantic request and reply models for the CRM
      common.py           shared query helpers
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
      api/                client.ts (typed fetch and error handling), hooks.ts
      ui/                 TopBar, ThemeToggle, PageBand, Panel, DataTable, ConfirmDelete, FormDialog,
                          SearchBox, SearchSelect, badges, Money, EmptyState, ServerDown
      lib/                money and date formatting, stages (names, color tokens, probabilities),
                          forms, theme (read, save and apply the mode)
      styles/             tokens.css (every color for both modes, fonts, spacing), global.css
    features/             one folder per area: its pages, query hooks (api.ts) and forms
      organizations/
      contacts/
      deals/
      activities/         timeline and activity form, used by contact and deal pages
      pipeline/           board, columns, cards, stage bar, reorder and keyboard logic
      dashboard/          hero figures, charts, funnel, follow-ups, recent activity
    test/render.tsx       test helper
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

The exact versions are in `package.json`, `frontend/package.json` and `uv.lock`.

Dark mode uses no extra library: it's CSS custom properties switched by an attribute on the page's root element, a small inline script in `index.html` that applies the saved mode before the first paint, and a Lucide sun/moon icon for the toggle. The app's stylesheet is linked from `index.html` rather than imported by the JavaScript, so it loads before the first paint under `npm run dev` too.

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

JSON over `/api`. Replies use the field names above. Errors use FastAPI's standard shape with status 404 or 422; a request addressed to any host other than `127.0.0.1` or `localhost` gets 400.

| Method and path | Does |
|---|---|
| `GET /api/organizations` | all, with contact count, open deal count, open value |
| `POST /api/organizations` · `GET/PATCH/DELETE /api/organizations/{id}` | create, read (with contacts and deals), update, delete |
| `GET /api/organizations/{id}/delete-impact` | counts of linked contacts and deals, for the delete dialog |
| `GET /api/contacts` | all, with organization name |
| `POST /api/contacts` · `GET/PATCH/DELETE /api/contacts/{id}` | as above; read includes organization, deals and timeline |
| `GET /api/contacts/{id}/delete-impact` | counts of deals and activities |
| `GET /api/deals` | all, with organization and contact names, expected revenue, late flag |
| `POST /api/deals` · `GET/PATCH/DELETE /api/deals/{id}` | as above; read includes timeline. PATCH applies E4, E6, E7, and keeps any probability sent with a stage change (Decision 6) |
| `GET /api/deals/{id}/delete-impact` | count of activities |
| `POST /api/deals/{id}/move` | body `{stage, index}`: puts the deal at `index` in `stage`'s column and renumbers both columns in one transaction; applies E4, E6, E7 when the stage changes |
| `POST /api/activities` · `PATCH/DELETE /api/activities/{id}` | create, update, delete (refused for stage changes) |
| `GET /api/dashboard` | every dashboard figure in one reply, computed with the server's local date |

The stage rules (E4, E6, E7) live in one place, `crm/pipeline.py`, used by both PATCH and move, so every path behaves the same. Expected revenue and the late flag are computed in the backend and returned, so the tables, pipeline and dashboard agree. The deal form sends a probability only when the user typed one.

### Instant updates

TanStack Query holds each list. On a pipeline drop, the board reorders its cards and recomputes totals in the browser at once (an optimistic update), then calls `move`. If the call fails, the board goes back and a toast says "Couldn't move the deal. Try again." After any change, the related queries (deals, the record's page, dashboard) are refreshed.

### Screens and look

**Design direction.** The visual reference is mockup D: `docs/mockups/d-final-dashboard.html` and `docs/mockups/d-final-pipeline.html`, each with a screenshot beside it. It takes mockup B's shell and dashboard, mockup C's kanban board style and a top-down funnel. Where this section and mockup D differ, this section wins. The mockups show light mode only; dark mode is described under **Dark mode** below. Everything else in this section describes light mode, which looks exactly as it did before dark mode was added, apart from the toggle.

**Shell.** A Midnight (`#073B4C`) top bar across the page, holding the Accountable mark and wordmark on the left, then links to Dashboard, Organizations, Contacts, Deals and Pipeline, each with a Lucide icon and Sea Mist text. The current page's link is a Sea Green pill with Midnight text. On the right, a quiet "All changes saved" note, then the mode toggle: a round icon button in Sea Mist, showing a moon in light mode (labelled "Switch to dark mode") and a sun in dark mode (labelled "Switch to light mode"), with a tooltip giving the same words. Under the bar, each page has a Midnight band holding its title and key figures, and the first row of white panels overlaps the band's lower edge. The rest of the page is `#F0F4F5`. Content sits in white panels rounded at 18 px, with no outline and a soft shadow. No single-edge borders, no top-of-page rule, no gradient fills except the light area under the revenue line.

**Type.** Instrument Sans for headings and text (page titles 28 px semibold, body 14 px), and for chart labels. JetBrains Mono for money, percentages, dates in tables and record ids, with tabular figures so columns line up. Instrument Serif only for the dashboard's greeting line, for example "Tuesday, 25 November".

**Color.** Midnight `#073B4C` for text. Sea Green for the main action button (Midnight text). Cerulean for links and information. Raspberry for Late, Overdue and delete buttons (white text). Small Sea Green or Marigold text is darkened (for example `#048A67` and `#B07A00`) to stay readable. Stage badges are filled pills in the stage colors from Decision 8. Contact statuses: Lead in Cerulean, Qualified in Marigold, Customer in Sea Green.

**Contrast.** Text meets WCAG AA: 4.5:1 for normal text, 3:1 for large text (24 px, or 18.5 px bold), icons, chart marks and the edges of form fields. In dark mode this holds everywhere. Light mode keeps the colors it had before dark mode, so some of its pairs fall below the rule and are kept as they are: white text on filled Cerulean and Raspberry pills and buttons (about 4.0:1 and 3.6:1); the see-through Midnight quiet text (about 3.6:1 to 3.7:1, and 2.5:1 for the quietest); Cerulean links (about 4.0:1 on panels, 3.6:1 on the page); the darkened small Sea Green and Marigold text (about 4.3:1 and 3.7:1); Sea Green, Marigold and Coral chart marks on white (1.6:1 to 2.4:1); and the pale edges of form fields and checkboxes (1.2:1 and 1.6:1). A unit test checks every text and background token pair against this rule: in dark mode every pair passes; in light mode each of these exceptions is pinned at today's value so it can't get worse.

**Color tokens.** Every color lives in `tokens.css`, as one set of custom properties for light mode and the same names overridden for dark mode. Components, charts and the funnel use only these tokens, never their own hex values, and nothing else overrides colors for dark mode.

**Tables.** Header row with sort arrows, rows 44 px high, a soft row hover, actions (pencil and bin icons) on the right. Search box and "New ..." button above, in the same panel.

**Forms.** Open in a dialog over the page. Labels above fields, required fields marked, "Save" and "Cancel". Organization and contact fields are searchable selects.

**Record pages.** A header with the name, key facts and Edit and Delete buttons. Below, two columns: details and linked records on the left, the timeline on the right with "Log activity" at its top. Timeline entries have a colored icon per type (note, call, email, stage change) on a vertical line.

**Pipeline.**
- Midnight band: the title "Pipeline", a line of open totals in mono ("$350,500 USD open · $177,500 USD expected · 9 open deals, 3 late", with expected revenue in Sea Green), the search box and the "New deal" button. Under them, a stage bar splits open value across New, Qualified, Proposal and Negotiation, each segment sized by its value and showing its value and share. These figures change the moment a card moves (P4).
- Board, on the light page below the band: six columns side by side with no column background, scrolling sideways if needed. Each column header has a small square in the stage color, the stage name and count, a "+" button that adds a deal at that stage (P5), then the column's total value and expected revenue (Won and Lost show "Last 6 months" instead of expected).
- Cards are white, rounded at 12 px: a small square with the organization's initials in the stage color, the deal name and organization, the value in mono with the probability, a thin probability bar in the stage color, and "Close 12 Dec 2026". A late card has a pale Raspberry fill, its close date in Raspberry and a "Late" badge. Won and Lost cards are see-through white.
- While dragging, the card lifts and tilts slightly with a deeper shadow, its old place fades, the column under it turns pale Sea Green, and a Sea Green slot opens where it will land.

**Dashboard.**
- Midnight band: the greeting in Instrument Serif ("Wednesday, 25 November"), a plain one-line summary under it ("3 follow-ups are overdue and 3 deals are past their close date."), and on the right three large mono figures: open pipeline, expected revenue (in Sea Green) and revenue won this month, each with a short note under it (open deal count; "Value × probability"; deals won this month and last month's revenue).
- First row: the revenue won line chart (Sea Green line, light area fill, last point marked with its value, a "USD" axis title), with a strip under it giving each month's revenue and deals won; the chart grows to match the follow-ups panel beside it (H6). Each follow-up has a small calendar tile with the day and month, the task, who or what it's for, and a round checkbox to mark it done. Overdue ones come first, with a pale Raspberry fill, a Raspberry calendar tile and "7 days overdue" in Raspberry. The panel lists every open follow-up.
- Second row, three panels:
  - **Sales funnel** (H4), the widest of the three. A top-down funnel: an open elliptical rim at the top, as if looking into it, then one curved slice per stage (New, Qualified, Proposal, Negotiation, Won) in the stage colors, narrowing by the value that reaches each stage, ending in a short spout under Won. A white seam separates the slices, and a soft flat highlight on the left side gives depth. Each slice shows its value in short form. To the right, a dotted leader line from each slice leads to its label: stage name, full value with USD, deal count and the share carried on from the stage before ("91% carried on"). Drawn as SVG from the dashboard data.
  - **Won and lost:** the bar chart of deals won (Sea Green) and lost (Raspberry) per month, with the win rate under it as a ring and "7 won, 4 lost in 6 months".
  - **Recent activity** (H5): a vertical timeline with a colored dot per type (call Sea Green, note Marigold, email Cerulean, stage change Midnight), the description, a link to the contact or deal (or "No longer linked" in italics) and the time. There's no "See all" link, because there's no page for it to open.

**Dark mode.** The same layout, type and shapes as light mode, with these surfaces and colors (BRAND.md):
- Page `#04232E`; panels, cards, dialogs and toasts black (`#000000`), rounded as in light mode, with no outline. Shadows are kept but matter less; the color step from page to panel does the work. Behind a dialog, the page is veiled in its own color (`#04232E` at 80%), so the black dialog stands apart from the black panels under it. Menus and chart tooltips, which float over black panels and dialogs, use a lifted `#0A2C38`.
- Text in Sea Mist (`#CDD8DB`), with quieter text (notes, axis labels, timestamps) in a dimmer Sea Mist that still meets 4.5:1 on both the page and black.
- The top bar and the page bands use a lifted Midnight, `#0B4F66`, so they stand apart from the `#04232E` page and from the black panels that overlap the band. Their text, the Sea Green current-page pill and the Sea Green figures are as in light mode.
- The Sea Green main button keeps its Midnight text. Small Sea Green, Marigold and Raspberry text uses the brand colors at full brightness or lighter, instead of the darkened light-mode shades. Links use a lighter Cerulean that meets 4.5:1 on both the page and black.
- Filled Cerulean and Raspberry pills and buttons (New, Lead, Late, Overdue, delete) use deeper shades (`#0C6A8A` and `#C9264D`) so their white text meets AA.
- Negotiation's Midnight, and Midnight for stage changes in timelines and recent activity, would vanish on black, so in dark mode they use Sea Mist with Midnight text (the dark-mode stand-in for Decision 8).
- Pale fills become deep tints of the same color on black: a late card, an overdue follow-up, the column under a dragged card, the drop slot. Won and Lost cards are see-through black.
- Form fields have a dark fill and a Sea Mist edge; focus outlines stay Cerulean, lightened to show on black.
- Charts follow the tokens: Sea Mist axis labels, dim gridlines and hover lines, lifted tooltips (as menus), the win-rate ring's track in a dark tint, and the light area under the revenue line in a faint Sea Green. The funnel keeps its stage colors, with seams in the panel color instead of white.

**Empty and error states.** Empty lists say what's missing and offer the add button ("No deals yet. Add a deal."). If the backend can't be reached, a panel says "Can't reach Accountable's server. Is `npm run dev` still running?"

**Tone.** Short plain labels: "New deal", "Log activity", "Delete contact?". Delete dialog example: "Delete Acme Ltd? Its 4 contacts and 3 deals will be kept, with no organization." Money always with USD (Decision 9).

### Testing

- **Backend (pytest):** every endpoint; the stage rules (probability, stage-change entries, close date on Won and Lost); move renumbering within and across columns; delete effects D1 to D3; dashboard figures against a small known data set; the Host check; the seed meets S1 to S3.
- **Frontend (Vitest):** money and date formatting, late flag display, column and board totals after a simulated move, form validation, the theme (default light, saving and reading the choice, ignoring a bad saved value or blocked storage, the toggle's label), and every token pair in both modes against the contrast rule.
- **End to end (Playwright, installed Chrome):** starts the app on its own ports and a freshly seeded test database, then walks the product the way a salesperson would: dashboard loads with data; add, search, sort, edit and delete in each table with the delete dialog; contact status filter; drag a card across and within columns, check totals, refresh and check it stayed; add a deal from a column; log an activity with a follow-up and see it on the timeline and dashboard; mark it done; mark a deal Won and see the dashboard change; switch to dark mode, see it applied, reload and see it kept, then switch back. Each test fails on any console error.
- **By hand, before a change is called done:** someone uses it end to end in a real browser, the way a salesperson would, checking each affected screen by eye against this spec and the brand, in both modes, with no errors in the browser's console. Passing tests is necessary, but it isn't enough.
