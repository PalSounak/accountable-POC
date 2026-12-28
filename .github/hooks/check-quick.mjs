import { createHash } from "node:crypto";
import { existsSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const event = JSON.parse(readFileSync(0, "utf8"));
const sessionId = event.sessionId ?? event.session_id;
const cwd = event.cwd ?? process.env.COPILOT_PROJECT_DIR;

if (!sessionId || !cwd) {
  throw new Error("agentStop event must include sessionId and cwd");
}

const sessionHash = createHash("sha256")
  .update(String(sessionId))
  .digest("hex");
const statePath = join(
  tmpdir(),
  `accountable-check-quick-${sessionHash}.state`,
);
const isWindows = process.platform === "win32";
const result = spawnSync(
  isWindows ? (process.env.ComSpec ?? "cmd.exe") : "npm",
  isWindows
    ? ["/d", "/s", "/c", "npm run check:quick"]
    : ["run", "check:quick"],
  {
    cwd,
    encoding: "utf8",
    maxBuffer: 10 * 1024 * 1024,
    shell: false,
    timeout: 10 * 60 * 1000,
  },
);

const output = [result.stdout, result.stderr].filter(Boolean).join("\n").trim();
const failure = result.error
  ? `${result.error.message}\n${output}`
  : result.status === 0
    ? null
    : `npm run check:quick exited with status ${result.status ?? "unknown"}\n${output}`;

if (!failure) {
  if (existsSync(statePath)) {
    unlinkSync(statePath);
  }
  process.stdout.write("{}\n");
} else if (existsSync(statePath)) {
  unlinkSync(statePath);
  process.stdout.write("{}\n");
} else {
  writeFileSync(statePath, "blocked once\n", { mode: 0o600 });
  const reason =
    `npm run check:quick failed. Fix these errors before finishing this turn:\n${failure}`.slice(
      0,
      18000,
    );
  process.stdout.write(`${JSON.stringify({ decision: "block", reason })}\n`);
}
