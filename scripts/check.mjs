// `npm run check`: every check, one after another. A failing check doesn't stop the others, so one
// run shows everything to fix. Ends with a summary, and fails if any check failed.
// `npm run check:quick` (--quick) leaves out the end-to-end tests.

import { spawnSync } from "node:child_process";

const quick = process.argv.includes("--quick");

const CHECKS = [
  ["Formatting (Prettier, ruff format)", "npm run format:check"],
  ["Lint (ESLint, ruff check)", "npm run lint"],
  ["Types (tsc, ty)", "npm run typecheck"],
  ["Secrets (gitleaks)", "npm run secrets"],
  ["Backend tests and coverage (pytest)", "npm run test:backend"],
  ["Frontend tests and coverage (Vitest)", "npm run test:frontend"],
  ...(quick ? [] : [["End-to-end tests (Playwright)", "npm run test:e2e"]]),
];

const results = [];
for (const [name, command] of CHECKS) {
  console.log(`\n━━━ ${name} ━━━\n> ${command}\n`);
  const started = Date.now();
  const { status } = spawnSync(command, { stdio: "inherit", shell: true });
  results.push({ name, ok: status === 0, seconds: (Date.now() - started) / 1000 });
}

console.log("\n━━━ Summary ━━━");
for (const { name, ok, seconds } of results) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}  (${seconds.toFixed(1)}s)`);
}
const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `\n${failed} of ${results.length} checks failed.` : "\nAll checks passed.");
process.exit(failed ? 1 : 0);
