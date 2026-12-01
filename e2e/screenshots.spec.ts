import path from "node:path";

import { expect, test } from "./fixtures";

// The dark-mode change's screenshots (docs/changes/dark-mode/). They're documentation, not
// compared anywhere, and the sample data is dated from today, so they'd change every day:
// `npm run screenshots` takes them, and `npm test` skips this file.
test.skip(process.env.SCREENSHOTS !== "1", "Run `npm run screenshots` to take the screenshots.");

const OUT = path.join(__dirname, "..", "docs", "changes", "dark-mode");

for (const theme of ["light", "dark"] as const) {
  for (const [name, url, ready] of [
    ["dashboard", "/", ".greet"],
    ["pipeline", "/pipeline", ".board"],
  ] as const) {
    test(`${name} in ${theme} mode`, async ({ page }) => {
      await page.addInitScript((mode) => localStorage.setItem("accountable-theme", mode), theme);
      await page.goto(url);
      await expect(page.locator(ready)).toBeVisible();
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: path.join(OUT, `${name}-${theme}.png`), fullPage: true });
    });
  }
}
