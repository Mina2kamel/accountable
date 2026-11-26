import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// Reset the test database to the sample data before the run.
export default function globalSetup() {
  const db = path.join(__dirname, ".data", "e2e.db");
  fs.mkdirSync(path.dirname(db), { recursive: true });
  execFileSync("uv", ["run", "python", "-m", "accountable.crm.seed"], {
    cwd: path.join(__dirname, ".."),
    env: { ...process.env, ACCOUNTABLE_DB: db },
    stdio: "inherit",
    shell: process.platform === "win32",
  });
}
