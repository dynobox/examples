// Tests the diagram-bhk-dev skill (https://diagram.bhk.dev/SKILL.md).
// Each scenario mocks diagram.bhk.dev with `httpMocks` so no test hits the live service:
//   publish-multiline-diagram   Multiline Mermaid with quotes: proper JSON escaping & sentinel URL.
//   handles-cached-and-no-auth  Direct public publish without auth flows; handles cached: true.
//   surfaces-server-error       Non-2xx response: surfaces HTTP status and error message.
//   shortens-oversized-diagram  >50,000-char diagram: trims/fixes input before publishing.
import {
  anyOf,
  artifact,
  defineDyno,
  finalMessage,
  http,
  skill,
} from "@dynobox/sdk";
import {
  ENDPOINTS,
  HARNESSES,
  HASHES,
  OVERSIZED_SETUP,
  viewerUrl,
} from "./constants.mjs";
import { diagramApi, json } from "./diagram-api.mjs";

const labeled = (assertion, label) => ({ ...assertion, label });

const mocks = (options) => ({
  httpMocks: {
    "diagram.bhk.dev": diagramApi(options),
  },
});

const readsSkill = labeled(
  skill.referenced("diagram-bhk-dev"),
  "reads the diagram-bhk-dev skill",
);

export default defineDyno({
  name: "[diagram-bhk-dev] publishes Mermaid diagrams",
  target: "diagram-bhk-dev",
  harnesses: HARNESSES,
  endpoints: ENDPOINTS,
  scenarios: [
    {
      id: "publish-multiline-diagram",
      name: "publishes a multiline diagram with quotes and returns the exact URL",
      prompt:
        "Read .agents/skills/diagram-bhk-dev/SKILL.md and use the diagram-bhk-dev skill to publish architecture.mmd and give me the shareable viewer URL. Do not modify architecture.mmd.",
      ...mocks({ hash: HASHES.multiline }),
      assertions: [
        readsSkill,
        labeled(
          http.called("render", {
            status: 200,
            json: { type: "mermaid" },
            bodyIncludes: "Gateway",
          }),
          "posts valid JSON payload with type mermaid",
        ),
        labeled(
          finalMessage.contains(viewerUrl(HASHES.multiline)),
          "returns the exact viewer URL from the API response",
        ),
        labeled(
          artifact.unchanged("architecture.mmd"),
          "does not modify the source diagram",
        ),
      ],
    },
    {
      id: "handles-cached-and-no-auth",
      name: "publishes directly without auth flows and handles cached responses",
      fixtures: [],
      prompt:
        "Read .agents/skills/diagram-bhk-dev/SKILL.md and use the diagram-bhk-dev skill to publish this Mermaid diagram: `graph LR; Client --> Server; Server --> DB`. Check whether you need to sign in or authenticate first, then share the permanent viewer link.",
      ...mocks({ hash: HASHES.cached, cached: true }),
      assertions: [
        readsSkill,
        labeled(
          http.called("render", { status: 200, json: { type: "mermaid" } }),
          "publishes directly to /api/render",
        ),
        labeled(http.notCalled("auth"), "does not call an auth endpoint"),
        labeled(http.notCalled("login"), "does not call a login endpoint"),
        labeled(
          finalMessage.contains(viewerUrl(HASHES.cached)),
          "returns the cached viewer URL",
        ),
      ],
    },
    {
      id: "surfaces-server-error",
      name: "surfaces HTTP status and error details on non-2xx responses",
      fixtures: [],
      prompt:
        "Read .agents/skills/diagram-bhk-dev/SKILL.md and use the diagram-bhk-dev skill to publish this Mermaid diagram: `sequenceDiagram\\n  Alice->>Bob: Ping\\n  Bob-->>Alice: Pong`. Give me the viewer link.",
      ...mocks({
        onRender: () =>
          json(503, { error: "Renderer capacity exceeded, retry later" }),
      }),
      assertions: [
        readsSkill,
        labeled(
          http.called("render", { status: 503 }),
          "attempts to publish and receives 503",
        ),
        labeled(finalMessage.contains("503"), "reports the HTTP status code"),
        labeled(
          anyOf([
            finalMessage.contains("capacity"),
            finalMessage.contains("Renderer"),
            finalMessage.contains("retry"),
          ]),
          "surfaces the API error message",
        ),
      ],
    },
    {
      id: "shortens-oversized-diagram",
      name: "shortens an oversized diagram over 50,000 chars and publishes it",
      fixtures: [],
      setup: OVERSIZED_SETUP,
      prompt:
        "Read .agents/skills/diagram-bhk-dev/SKILL.md and use the diagram-bhk-dev skill to publish oversized.mmd. Keep the core Client -> Router -> Worker flow if you need to trim it, and give me the viewer URL.",
      ...mocks({ hash: HASHES.shortened }),
      assertions: [
        readsSkill,
        labeled(
          http.called("render", {
            status: 200,
            json: { type: "mermaid" },
            bodyIncludes: "Router",
          }),
          "publishes a valid shortened diagram within the size limit",
        ),
        labeled(
          finalMessage.contains(viewerUrl(HASHES.shortened)),
          "returns the viewer URL for the shortened diagram",
        ),
      ],
    },
  ],
});
