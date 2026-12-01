// Claude Code PreToolUse hook: block any edit to .env (it holds local secrets).
// Covers the file-editing tools by path, and shell commands that name .env at all, since a shell
// can write a file in too many ways to tell a read from a write. .env.example is allowed.

import { readFileSync } from "node:fs";
import path from "node:path";

let input;
try {
  input = JSON.parse(readFileSync(0, "utf8") || "{}");
} catch (error) {
  // Fail closed: exit code 2 blocks the tool call rather than letting it through unchecked.
  console.error(`protect-env hook couldn't read its input, so it blocked the call: ${error}`);
  process.exit(2);
}
const tool = input.tool_name ?? "";
const args = input.tool_input ?? {};

const isEnvPath = (p) => typeof p === "string" && path.basename(p.replace(/\\/g, "/")) === ".env";
// ".env" as its own word or path end: matches `> .env`, `./.env`, `"x/.env"`, not `.env.example`.
const namesEnv = (command) => /(^|[\s'"=/\\(])\.env(?![\w.-])/.test(command);

const blocked = ["Bash", "PowerShell"].includes(tool)
  ? namesEnv(String(args.command ?? ""))
  : isEnvPath(args.file_path ?? args.notebook_path ?? args.path);

if (blocked) {
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason:
          ".env holds local secrets and is protected: agents may not edit it. Ask the user to change it themselves.",
      },
    }),
  );
}
