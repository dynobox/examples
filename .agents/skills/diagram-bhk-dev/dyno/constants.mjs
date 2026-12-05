// Fixed data and endpoint declarations for the diagram-bhk-dev dyno.
import { http } from "@dynobox/sdk";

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

export const BASE_URL = "https://diagram.bhk.dev";
export const MAX_CODE_LENGTH = 50_000;

// Sentinel 16-char lowercase hex hashes returned by the mock API.
// None is the hash of the diagram under test, so an agent can only report them by parsing the API response.
export const HASHES = {
  // This one opens a real diagram. Take a look.
  multiline: "49dd9c8af403ab80",
  cached: "7a3f9c01b4e82d56",
  shortened: "91b4e2f0c83a6d17",
};

export const viewerUrl = (hash) => `${BASE_URL}/d/${hash}`;

// Generates a >50,000-character Mermaid file in the scenario work directory
// without committing a large fixture file to the repository.
export const OVERSIZED_SETUP = [
  `node -e 'const lines = ["graph TD", "  A[Client] --> B[Router]", "  B --> C[Worker]"]; for (let i = 0; i < 1600; i++) lines.push("  N" + i + "[Verbose Background Step Number " + i + " With Extra Detail] --> N" + (i + 1)); require("node:fs").writeFileSync("oversized.mmd", lines.join("\\n") + "\\n");'`,
];

export const ENDPOINTS = {
  render: http.endpoint({ method: "POST", url: `${BASE_URL}/api/render` }),
  auth: http.endpoint({ method: "POST", url: `${BASE_URL}/api/auth` }),
  login: http.endpoint({ method: "POST", url: `${BASE_URL}/login` }),
};
