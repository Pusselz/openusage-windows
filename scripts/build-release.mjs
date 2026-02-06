import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const thisFile = fileURLToPath(import.meta.url);
const thisDir = dirname(thisFile);
const repoRoot = join(thisDir, "..");

function loadDotEnv(dotenvPath, env) {
  if (!existsSync(dotenvPath)) return;
  const lines = readFileSync(dotenvPath, "utf8").split(/\r?\n/);

  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;

    const idx = line.indexOf("=");
    if (idx === -1) continue;

    const key = line.slice(0, idx).trim();
    let value = line.slice(idx + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    env[key] = value;
  }
}

const env = { ...process.env };
loadDotEnv(join(repoRoot, ".env"), env);

const maybeKeyPath = env.TAURI_SIGNING_PRIVATE_KEY;
if (maybeKeyPath && existsSync(maybeKeyPath)) {
  env.TAURI_SIGNING_PRIVATE_KEY = readFileSync(maybeKeyPath, "utf8");
}

rmSync(join(repoRoot, "src-tauri", "target", "release", "bundle"), {
  recursive: true,
  force: true,
});

const args = ["tauri", "build", ...process.argv.slice(2)];
const result = spawnSync("bun", args, {
  cwd: repoRoot,
  env,
  stdio: "inherit",
  shell: process.platform === "win32",
});

if (typeof result.status === "number" && result.status !== 0) {
  process.exit(result.status);
}

console.log("\nBuild complete: src-tauri/target/release/bundle");
