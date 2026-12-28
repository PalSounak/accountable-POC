import { readFileSync } from "node:fs";

const event = JSON.parse(readFileSync(0, "utf8"));
const toolName = String(event.toolName ?? event.tool_name ?? "");
const toolArgs = event.toolArgs ?? event.tool_input ?? {};
const serializedArgs =
  typeof toolArgs === "string" ? toolArgs : JSON.stringify(toolArgs);
const mentionsEnvFile =
  /(?:^|[\\/"'`=:\s([{,])\.env(?=$|[\\/: \t\r\n"'`,;)}\]])/i.test(
    serializedArgs,
  );

if (!mentionsEnvFile) {
  process.stdout.write("{}\n");
  process.exit(0);
}

const isReadOnlyTool = /^(read|search|grep|find|glob)/i.test(toolName);
const isShellTool = /(bash|powershell|shell|terminal)/i.test(toolName);

if (isReadOnlyTool && !isShellTool) {
  process.stdout.write("{}\n");
  process.exit(0);
}

process.stdout.write(
  `${JSON.stringify({
    permissionDecision: "deny",
    permissionDecisionReason:
      "This repository's Copilot hook prevents edits to .env files.",
  })}\n`,
);
