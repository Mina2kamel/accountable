# Plan: dark mode

Builds the change in `intent.md`, as described in `docs/spec.md` (Decision 13, G5, G9, and Contrast, Color tokens and Dark mode under Screens and look).

The approach:

- Every color becomes a CSS custom property in `tokens.css`. Light values sit on `:root`; dark values override the same names under `:root[data-theme="dark"]`.
- Components, charts and the funnel refer only to `var(--…)`.
- A small theme module reads and saves the choice in localStorage under `accountable-theme` (`"light"` or `"dark"`) and sets `data-theme` on `<html>`.
- An inline script in `index.html` does the same before React loads, so a saved dark mode is in place before the first paint.
- No new dependencies. The toggle uses Lucide's `Sun` and `Moon`, and Sonner takes a `theme` prop.

## Files that change

**Styles and theme**

| File | Change |
|---|---|
| `frontend/src/shared/styles/tokens.css` | Gains every color now hard-coded elsewhere, under named tokens with today's light values: stage fills and inks, funnel shades, timeline icon inks, chart axis, grid, tooltip and ring track, band-on-Midnight, white surfaces, shadows. Adds the `:root[data-theme="dark"]` block with the dark values from the spec, plus `color-scheme: dark` so scrollbars and native date pickers follow. |
| `frontend/src/shared/styles/global.css` | Its 41 literal colors (hex and `rgba`) become tokens. Sonner toast styling uses tokens. No dark-specific rules here: dark mode comes only from token values. |
| `frontend/src/shared/lib/theme.ts` (new) | `readTheme()` returns light by default, and also when the stored value is bad or storage throws. `saveTheme()` and `applyTheme()` set the attribute and save the choice, and `useTheme()` is the React hook the toggle uses. |
| `frontend/index.html` | Adds an inline script in `<head>`, about five lines in a try/catch, that reads `accountable-theme` and sets `data-theme="dark"` when the value is `"dark"`. |

**Components**

| File | Change |
|---|---|
| `frontend/src/shared/ui/ThemeToggle.tsx` (new) | A round icon button: a moon labelled "Switch to dark mode", or a sun labelled "Switch to light mode", with a matching tooltip. |
| `frontend/src/shared/ui/TopBar.tsx` | Renders `ThemeToggle` after the saved note. |
| `frontend/src/main.tsx` | Passes the current theme to `<Toaster theme=…>`. |
| `frontend/src/shared/lib/stages.ts` | `COLORS` and each stage's `color` and `ink` become `var(--stage-…)` strings instead of hex, so Negotiation can switch to Sea Mist in dark mode and New and Lost to their deeper shades. |
| `frontend/src/features/dashboard/Funnel.tsx` | Its own stage shades, the rim fill, the white seams and the sheen, and the leader-line grey all become tokens. |
| `frontend/src/features/dashboard/RevenueChart.tsx`, `WonLostChart.tsx` | Axis text, gridlines, tooltip background and shadow, the hover cursor, the last-point dot and the ring track become tokens. |
| `frontend/src/features/activities/Timeline.tsx` | The icon ink colors become tokens. |
| `frontend/src/features/pipeline/StageBar.tsx` | `ON_MIDNIGHT` becomes a token. |
| `frontend/src/features/pipeline/PipelinePage.tsx`, `frontend/src/features/deals/DealPage.tsx` | The inline `#fff` becomes a token. |

**Tests**

| File | Change |
|---|---|
| `frontend/src/shared/lib/theme.test.ts` (new) | Unit tests for the theme module (see Proof). |
| `frontend/src/shared/ui/ThemeToggle.test.tsx` (new) | Unit tests for the toggle (see Proof). |
| `frontend/src/shared/styles/contrast.test.ts` (new) | Reads `tokens.css` as raw text, works out each mode's values (blending `rgba` over its background), and checks a listed set of text and background pairs against WCAG AA. |
| `frontend/src/shared/styles/tokens.test.ts` (new) | Fails if any `.ts`/`.tsx` file outside `tokens.css` holds a hex or `rgb(a)` color, apart from the test files that check those values. This keeps "colors in one place" true. |
| `frontend/src/shared/lib/stages.test.ts`, `Badges.test.tsx` and any test that asserts a hex | Updated to expect the token names. |
| `e2e/theme.spec.ts` (new) | The end-to-end toggle test (see Proof). |
| `e2e/screenshots.spec.ts` (new) | Saves the four screenshots. It's skipped unless `SCREENSHOTS=1` is set, so `npm test` never rewrites them. |
| `package.json` | Adds `"screenshots": "node scripts/screenshots.mjs"`. |
| `scripts/screenshots.mjs` (new) | Sets `SCREENSHOTS=1` and runs `playwright test e2e/screenshots.spec.ts`. It works the same on Windows, Mac and Linux, without adding `cross-env`. |

**Docs**

| File | Change |
|---|---|
| `docs/changes/dark-mode/dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png`, `pipeline-dark.png` (new) | The screenshots, from `npm run screenshots`. |
| `docs/spec.md` | Already updated. Revisit only if the build forces a difference, such as a dark value that has to change to pass contrast. |
| `docs/STATUS.md` | Records dark mode as done. |

## Order of work

**Phase 0: Baseline**

1. Start the app on a freshly seeded database and take full-page screenshots, in light mode, of every page type: dashboard, the three tables, the three record pages, the pipeline, a form dialog and a delete dialog. Save them in the scratchpad. They're the reference for "light mode looks exactly as today".

**Phase 1: Move every color into tokens, with no visible change**

2. Add the missing tokens to `tokens.css` with today's exact light values.
3. Replace the literals in `global.css`, `stages.ts`, `Funnel.tsx`, the two charts, `Timeline.tsx`, `StageBar.tsx`, `PipelinePage.tsx` and `DealPage.tsx`.
4. Add `tokens.test.ts` and update the existing tests that assert hex values.
5. Run `npm run check`. Retake the Phase 0 screenshots and compare them pixel by pixel. They must match exactly. Fix any difference before going on.

**Phase 2: Theme switching, with dark values as placeholders**

6. Write `theme.ts` and its unit tests.
7. Add the inline script to `index.html`.
8. Write `ThemeToggle.tsx` and its tests, then add it to `TopBar`.
9. Pass `theme` to Sonner's `Toaster`.
10. Add the `[data-theme="dark"]` block with rough values, just enough to see the switch work everywhere.
11. Write `e2e/theme.spec.ts`. Run `npm run check`.
12. Compare the light screenshots again. The only allowed difference is the new toggle in the top bar.

**Phase 3: The real dark palette**

13. Set the dark values from the spec: page `#04232E`, black panels, Sea Mist text and a dimmer Sea Mist for quieter text, `#0B4F66` for the bar and bands, the deeper Cerulean and Raspberry fills, Sea Mist for Negotiation and stage changes, deep tints for the pale fills, see-through black for Won and Lost cards, dark form fields, and a lightened focus ring.
14. Write `contrast.test.ts` and adjust values until it passes in dark mode. Light mode is checked with the spec's two listed exceptions.
15. Go through every screen by eye in dark mode, section by section:
    - shell and bands
    - the three tables, including search, sort and empty states
    - forms, selects and the native date fields
    - delete dialogs and toasts
    - the three record pages with their timelines
    - the pipeline, including dragging, the drop slot, and late, Won and Lost cards
    - the dashboard: hero figures, both charts with their tooltips, the funnel, follow-ups and recent activity
    - the server-down panel

**Phase 4: Proof and docs**

16. Write `e2e/screenshots.spec.ts` and the `screenshots` script, then save the four images.
17. Bring `spec.md` up to date if Phase 3 changed any value, and update `STATUS.md`.
18. Run the full `npm run check`, then do the by-hand pass in a real browser in both modes, checking the console for errors.

## Risks

| Risk | What we do about it |
|---|---|
| Light mode drifts while colors are moved into tokens. Funnel and chart shades differ subtly from the brand colors, and `rgba` values could be rounded. | Phase 1 changes nothing visible and is gated on a pixel-exact match with the Phase 0 baseline. Tokens keep the exact existing values, including the funnel's own shades. |
| SVG presentation attributes (`fill="var(--x)"`) and Recharts props may not resolve CSS variables in every place, such as gradient `stopColor` or the area fill. | Chrome, the only browser in scope and in the end-to-end tests, resolves `var()` in presentation attributes. Where a prop doesn't, set it through `style` instead. The Phase 3 visual pass covers every chart element, tooltips included. |
| A flash of light mode on reload, or the toggle showing the wrong icon for a moment. | The inline script sets `data-theme` before any CSS paints. `useTheme()` starts from the attribute on `<html>`, not from React's default. The end-to-end test reloads and checks the mode without waiting for the app to load. |
| The inline script and `theme.ts` duplicate the storage key and logic, and could drift apart. | Keep the script to the bare minimum: read the key, set the attribute. Put a comment on both naming the other. The end-to-end reload test fails if they disagree. |
| Unit tests in jsdom can't see CSS, so dark-mode bugs pass them. | The contrast test checks values directly from `tokens.css`. The end-to-end test checks computed colors in a real browser. Phase 3's by-hand pass covers the rest. |
| A component's hard-coded color is missed, so a white patch shows in dark mode. | `tokens.test.ts` bans color literals outside `tokens.css`. The Phase 3 pass covers every screen, including hover, drag and error states. |
| Native controls (date picker, scrollbars, autofill) stay light. | `color-scheme: dark` in the dark block. Check them in Phase 3. |
| Swapping Negotiation to Sea Mist in dark mode confuses people who learned Midnight. | It's in the spec as the dark-mode stand-in for Decision 8. Confirm it by eye on the pipeline and funnel screenshots. |
| The `#0B4F66` bar and bands look off-brand next to the page. | Judge it in the Phase 3 screenshots. It's one token, so changing it is cheap. Any change goes back into `spec.md`. |
| Screenshots change daily, because the sample data is dated relative to today, and a test that rewrites them during `npm test` would dirty the tree. | The screenshot spec runs only with `SCREENSHOTS=1`. The images are documentation, not compared in CI. |
| localStorage is shared across ports on `localhost`, so the end-to-end tests could leak the mode between tests. | Each Playwright test gets a fresh browser context, so its storage starts empty. The theme test sets the mode itself and never relies on another test. |

## Proof

**Unit tests (Vitest)**

`theme.test.ts`:
- With nothing saved, the theme is light.
- A saved `"dark"` reads as dark, and a saved `"light"` reads as light.
- A bad value (`"blue"`, an empty string) reads as light.
- If localStorage throws when reading or saving, the theme is light and nothing crashes.
- `applyTheme("dark")` sets `data-theme="dark"` on `<html>` and saves `"dark"`. `applyTheme("light")` removes the attribute and saves `"light"`.

`ThemeToggle.test.tsx`:
- In light mode, the button is labelled "Switch to dark mode" and shows the moon.
- Clicking it switches to dark: the label becomes "Switch to light mode", the sun shows, and the attribute and storage are both set.
- Clicking again goes back to light.
- It can be used from the keyboard, with Enter and Space.

`TopBar` (an existing or new test): the toggle is in the top bar, after the "All changes saved" note.

`contrast.test.ts`:
- In dark mode, every listed text and background pair meets AA: 4.5:1 for normal text, 3:1 for large text, icons, chart marks and field edges. The pairs cover body and quiet text on the page and on panels, links, small Sea Green, Marigold and Raspberry text, each stage pill and status badge, the main button, Late and Overdue, text on the bar and band, and Sea Green figures on the band.
- In light mode, the same pairs meet the same rule, except the two exceptions the spec lists (white on Cerulean and Raspberry fills). Those are asserted to be exactly today's values, so they can't get worse unnoticed.

`tokens.test.ts`: no `.ts`/`.tsx` source file outside the styles holds a color literal.

`stages.test.ts`, `Badges.test.tsx`: stage and status colors point to their tokens.

Coverage stays at 80% or more.

**End-to-end tests (Playwright)**

`e2e/theme.spec.ts`:
1. A fresh visit to the dashboard opens in light mode. `<html>` has no `data-theme`, the page background is `#F0F4F5`, and the toggle reads "Switch to dark mode".
2. Clicking the toggle switches at once: `data-theme="dark"`, the page background is `#04232E`, a panel is black, body text is Sea Mist, and the toggle reads "Switch to light mode".
3. After a reload it's still dark, checked straight after loading, before the app has drawn, to catch a flash. The other main pages are dark too: Organizations, Contacts, Deals and Pipeline.
4. A dialog (New deal) and a toast (saving it) show dark surfaces.
5. Clicking the toggle goes back to light. After a reload it's still light.
6. No console errors (the shared fixture).

All existing end-to-end tests still pass unchanged in light mode.

**Other proof**

- `npm run check` passes, with nothing weakened.
- Light mode matches the Phase 0 baseline pixel for pixel after Phase 1, and differs only by the toggle after Phase 2.
- The four screenshots are saved in `docs/changes/dark-mode/`.
- The by-hand pass in a real browser covers every section in both modes, with no console errors.
