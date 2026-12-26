import { spawnSync } from "node:child_process";
if (!process.env.SARVAM_API_KEY) {
  console.error("Missing SARVAM_API_KEY in .env.local.");
  process.exit(1);
}
const result = spawnSync(
  process.execPath,
  ["node_modules/vitest/vitest.mjs", "run", "tests/live-sarvam.test.ts"],
  { stdio: "inherit", env: { ...process.env, BACHAT_RUN_LIVE_TESTS: "1" } },
);
process.exitCode = result.status ?? 1;
