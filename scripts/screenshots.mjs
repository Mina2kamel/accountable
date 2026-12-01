// `npm run screenshots`: saves the dark-mode change's screenshots of the dashboard and pipeline,
// in both modes, to docs/changes/dark-mode/. Sets SCREENSHOTS=1 the same way on every system.

import { spawnSync } from "node:child_process";

const { status } = spawnSync("npx playwright test e2e/screenshots.spec.ts", {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, SCREENSHOTS: "1" },
});
process.exit(status ?? 1);
