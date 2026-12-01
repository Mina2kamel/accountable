// Claude Code Stop hook: when the agent finishes a turn, run `npm run check:quick`. If it fails,
// block the stop once and send the failing checks' output back to the agent to fix.
// When the agent is already continuing because of this hook (stop_hook_active), let it stop,
// so this can never loop.

import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { stripVTControlCharacters } from "node:util";

const MAX_CHARS = 12_000;

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
if (input.stop_hook_active) process.exit(0);

const result = spawnSync("npm run check:quick", {
  cwd: process.env.CLAUDE_PROJECT_DIR || process.cwd(),
  shell: true,
  encoding: "utf8",
  maxBuffer: 64 * 1024 * 1024,
});
if (result.status === 0) process.exit(0);

// check.mjs prints "━━━ <name> ━━━" before each check and "FAIL  <name>  (…)" in its summary.
// Send back only the sections of the checks that failed, then the summary.
const output = stripVTControlCharacters(`${result.stdout ?? ""}${result.stderr ?? ""}`);
const sections = output.split(/^(?=━━━ )/m);
const summary = sections.find((s) => s.startsWith("━━━ Summary")) ?? "";
const failed = [...summary.matchAll(/^FAIL {2}(.+?) {2}\(/gm)].map((m) => m[1]);
const details = sections.filter((s) => failed.some((name) => s.startsWith(`━━━ ${name} ━━━`)));
let report = [...details, summary].join("\n").trim() || output.trim();
if (report.length > MAX_CHARS) report = `…(cut)\n${report.slice(-MAX_CHARS)}`;

console.log(
  JSON.stringify({
    decision: "block",
    reason: `npm run check:quick failed. Fix these without weakening any rule (ask the user if a rule doesn't suit), then finish:\n\n${report}`,
  }),
);
