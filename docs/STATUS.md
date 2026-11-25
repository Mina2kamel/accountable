The project has not yet started building.

- `docs/intent.md` updated with decisions on stage probabilities, deletes, required fields, timelines, sample data size and speed.
- `docs/spec.md` rewritten with the MVP's requirements and design, following the brand, with 12 decisions at the top.
- All 12 proposed answers agreed. `docs/spec.md` lists them as Decisions, and `docs/intent.md` now records them and no longer has the open question about unlinked activities. Ready to start building.
- `docs/mockups/` holds three design directions for the dashboard and pipeline, each as HTML with a Playwright screenshot beside it: A Classic (white sidebar), B Midnight header (dark top bar and hero), C Rail (icon rail with a Today side column).
- Design direction chosen: B's shell and dashboard, C's kanban board, and a new top-down funnel. Mockup D (`docs/mockups/d-final-*`) shows it, and `docs/spec.md` (Screens and look, H4, P5) describes it.
- `docs/plan.md` written: files that change, nine phases of work (0 to 8), risks, and the unit, end-to-end and by-hand tests that prove it. No code yet.
- Code layout changed to group by business area: backend `core/` and `crm/` (routes and queries together, no service layer), frontend `shared/` and `features/<area>/`. Updated in `docs/spec.md` (Repository layout) and `docs/plan.md`.
