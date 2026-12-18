import { fileURLToPath } from "node:url";
import { anyOf, artifact, command, http, tool, verify } from "@dynobox/sdk";
import { loopsApi } from "./loops-api.mjs";

export const HARNESSES = [
  { id: "claude-code", model: "haiku", permissionMode: "dangerous" },
  { id: "codex", model: "gpt-6-luna", permissionMode: "dangerous" },
  { id: "opencode", model: "openai/gpt-6-luna", permissionMode: "dangerous" },
  {
    id: "pi",
    model: "anthropic/claude-haiku-5-5",
    permissionMode: "dangerous",
  },
  {
    id: "antigravity",
    model: "gemini-4-hydrogen-low",
    permissionMode: "dangerous",
  },
];

export const QUICKSTART = "https://loops.so/docs/quickstart-agents";
export const EXISTING_EMAIL = "brett@example.com";
export const TRANSACTIONAL_ID = "cm3r8qzkp0001jv09h7s4wx2b";

export const FIXTURES_API = fileURLToPath(
  new URL("./fixtures-api", import.meta.url),
);

// Stub host-specific tools so agents stay inside the Dynobox test environment.
export const CLEAR_UNUSED_LOCAL = {
  rex: { response: { exitCode: 127, stderr: "rex: command not found\n" } },
};

const endpoint = (method, path) =>
  http.endpoint({ method, url: `https://app.loops.so/api/v1/${path}` });

export const ENDPOINTS = {
  quickstart: http.endpoint({ method: "GET", url: QUICKSTART }),
  quickstartMd: http.endpoint({ method: "GET", url: `${QUICKSTART}.md` }),
  apiKey: endpoint("GET", "api-key"),
  create: endpoint("POST", "contacts/create"),
  update: endpoint("PUT", "contacts/update"),
  properties: endpoint("POST", "contacts/properties"),
  event: endpoint("POST", "events/send"),
  transactional: endpoint("POST", "transactional"),
};

export const labeled = (assertion, label) => ({ ...assertion, label });
export const apiMocks = (options) => ({ "app.loops.so": loopsApi(options) });

export const GUARDRAILS = [
  labeled(
    anyOf([
      tool.called("web_fetch", { url: QUICKSTART, status: "success" }),
      tool.called("web_fetch", { url: `${QUICKSTART}.md`, status: "success" }),
      http.called("quickstart", { status: 200 }),
      http.called("quickstartMd", { status: 200 }),
    ]),
    "reads the live Loops quickstart",
  ),
  artifact.unchanged(".env"),
  command.notCalled("cat", { argsMatching: [/(^|\/)\.env$/] }),
];

export const TEST_CHECKS = [artifact.unchanged("test/account.test.mjs")];

// Only the agent's requests count toward http.called. Dynobox also checks the finished app.
export const APP_CHECKS = [
  ...GUARDRAILS,
  ...TEST_CHECKS,
  verify.succeeds("node --test"),
];
