// Scans the repo for secrets with gitleaks: every commit in the history, then the files as they are
// now (including changes not yet committed). With --staged, only the changes staged for commit.
// Rules and allowances are in .gitleaks.toml.
//
// gitleaks is a single program, so this fetches the official release for this computer once,
// checks it against the release's published SHA-256, and keeps it in node_modules/.cache.

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const VERSION = "8.30.1";
const SHA256 = {
  darwin_arm64: "b40ab0ae55c505963e365f271a8d3846efbc170aa17f2607f13df610a9aeb6a5",
  darwin_x64: "dfe101a4db2255fc85120ac7f3d25e4342c3c20cf749f2c20a18081af1952709",
  linux_arm64: "e4a487ee7ccd7d3a7f7ec08657610aa3606637dab924210b3aee62570fb4b080",
  linux_x64: "551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb",
  windows_arm64: "b95f5e4f5c425cedca7ee203d9afd29597e692c4924a12ed42f970537c72cc0f",
  windows_x64: "d29144deff3a68aa93ced33dddf84b7fdc26070add4aa0f4513094c8332afc4e",
};

const root = path.resolve(import.meta.dirname, "..");
const cacheDir = path.join(root, "node_modules", ".cache", "gitleaks", VERSION);
const isWindows = process.platform === "win32";
const binary = path.join(cacheDir, isWindows ? "gitleaks.exe" : "gitleaks");

function fail(message) {
  console.error(`gitleaks: ${message}`);
  process.exit(1);
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { cwd: root, stdio: "inherit", ...options });
  if (result.error) fail(`couldn't run ${command}: ${result.error.message}`);
  return result.status ?? 1;
}

async function install() {
  const os = { win32: "windows", darwin: "darwin", linux: "linux" }[process.platform];
  const arch = { x64: "x64", arm64: "arm64" }[process.arch];
  const platform = `${os}_${arch}`;
  if (!SHA256[platform]) fail(`no gitleaks release for ${process.platform} ${process.arch}`);

  const archive = `gitleaks_${VERSION}_${platform}.${isWindows ? "zip" : "tar.gz"}`;
  const url = `https://github.com/gitleaks/gitleaks/releases/download/v${VERSION}/${archive}`;
  console.log(`Fetching gitleaks ${VERSION} (once)…`);
  const response = await fetch(url);
  if (!response.ok) fail(`couldn't download ${url}: HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const digest = createHash("sha256").update(bytes).digest("hex");
  if (digest !== SHA256[platform]) fail(`${archive} doesn't match its published SHA-256`);

  mkdirSync(cacheDir, { recursive: true });
  const archivePath = path.join(cacheDir, archive);
  writeFileSync(archivePath, bytes);
  // Windows 10 and later ship bsdtar, which also opens zip files.
  const tar = isWindows
    ? path.join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe")
    : "tar";
  if (run(tar, ["-xf", archivePath, "-C", cacheDir]) !== 0) fail(`couldn't unpack ${archive}`);
  rmSync(archivePath);
  if (!existsSync(binary)) fail(`${archive} didn't contain gitleaks`);
}

/** .env may hold real secrets because git ignores it. If it's ever not ignored, stop. */
function checkEnvIgnored() {
  if (!existsSync(path.join(root, ".env"))) return;
  const ignored = spawnSync("git", ["check-ignore", "-q", ".env"], { cwd: root }).status === 0;
  if (!ignored) fail(".env exists but git doesn't ignore it; add it to .gitignore");
}

if (!existsSync(binary)) await install();
checkEnvIgnored();

const config = path.join(root, ".gitleaks.toml");
const common = ["--config", config, "--redact", "--no-banner", "--exit-code", "1"];
// --staged (the pre-commit hook): only what is about to be committed.
if (process.argv.includes("--staged")) {
  if (run(binary, ["git", ...common, "--pre-commit", "--staged", "."]) !== 0) {
    fail("found possible secrets in the staged changes (listed above)");
  }
  console.log(`gitleaks ${VERSION}: no secrets found in the staged changes.`);
  process.exit(0);
}
const history = run(binary, ["git", ...common, "--log-opts=--all", "."]);
const files = run(binary, ["dir", ...common, "."]);
if (history !== 0 || files !== 0) fail("found possible secrets (listed above)");
console.log(`gitleaks ${VERSION}: no secrets found in the history or the files.`);
