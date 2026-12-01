# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section.

## Constraints

- Light mode stays the default, and the app remembers the choice.
- Light mode looks exactly as it does today, apart from the toggle.
- Colors stay in one place, as tokens, with no scattered overrides.
- Text in dark mode meets WCAG AA contrast: 4.5:1 for normal text, 3:1 for large text, icons and chart marks. spec.md gains this rule for both modes.
- Charts, dialogs and messages follow the mode too.
- No new dependencies unless the plan makes the case for one.
- The dark look follows BRAND.md: page background `#04232E`, black panels and cards. The Midnight top bar and page bands are adjusted only as far as needed to stand apart from the page, and those values are tokens too.
- The toggle is a sun/moon icon button at the right of the top bar, beside "All changes saved". The choice is saved in the browser's localStorage, with no backend change.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.
