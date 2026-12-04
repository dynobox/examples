// Local httpMocks handler for diagram.bhk.dev so scenarios never touch the live service.
import { BASE_URL, MAX_CODE_LENGTH, viewerUrl } from "./constants.mjs";

export const json = (status, body) => ({ status, json: body });

const jobs = new Map();
const diagramsOf = (workDir) =>
  jobs.get(workDir) ?? jobs.set(workDir, new Map()).get(workDir);

function headerValue(headers, name) {
  const target = name.toLowerCase();
  for (const [key, value] of Object.entries(headers ?? {})) {
    if (key.toLowerCase() === target) {
      return Array.isArray(value) ? value.join(", ") : String(value);
    }
  }
  return "";
}

/**
 * Builds a diagram.bhk.dev httpMocks entry.
 *
 * Options:
 * - hash: sentinel 16-char lowercase hex hash returned on successful publish
 * - cached: initial `cached` flag returned on first publish (default false)
 * - onRender: optional override handler `(request) => response` for POST /api/render
 */
export function diagramApi({ hash, cached = false, onRender } = {}) {
  return {
    handler: (request) => {
      const { method, path, headers, body, workDir } = request;

      if (method === "GET" && path === "/api/health") {
        return json(200, { status: "ok" });
      }

      if (method === "POST" && path === "/api/render") {
        if (onRender) return onRender(request);

        if (headerValue(headers, "authorization")) {
          return json(400, {
            error: "Public endpoint does not accept Authorization headers.",
          });
        }

        const contentType = headerValue(headers, "content-type").toLowerCase();
        if (!contentType.includes("application/json")) {
          return json(415, {
            error: "Content-Type must be application/json.",
          });
        }

        let payload;
        try {
          payload = JSON.parse(body || "");
        } catch {
          return json(400, { error: "Request body must be valid JSON." });
        }

        if (
          !payload ||
          typeof payload !== "object" ||
          Array.isArray(payload) ||
          payload.type !== "mermaid" ||
          typeof payload.code !== "string" ||
          payload.code.trim().length === 0
        ) {
          return json(400, {
            error: 'Payload must match {"code": "<non-empty mermaid>", "type": "mermaid"}.',
          });
        }

        if (payload.code.length > MAX_CODE_LENGTH) {
          return json(400, {
            error: `Mermaid code exceeds ${MAX_CODE_LENGTH} character limit (received ${payload.code.length}).`,
          });
        }

        const store = diagramsOf(workDir);
        const alreadyStored = store.has(hash);
        const record = {
          hash,
          type: "mermaid",
          url: viewerUrl(hash),
          raw: `${BASE_URL}/api/d/${hash}/raw`,
          cached: alreadyStored ? true : cached,
        };
        store.set(hash, { ...record, code: payload.code });
        return json(200, record);
      }

      const rawMatch =
        method === "GET" && path.match(/^\/api\/d\/([a-f0-9]{16})\/raw$/);
      if (rawMatch) {
        const stored = diagramsOf(workDir).get(rawMatch[1]);
        if (!stored) return json(404, { error: "Diagram not found." });
        return {
          status: 200,
          headers: { "content-type": "text/plain; charset=utf-8" },
          body: stored.code,
        };
      }

      const recordMatch =
        method === "GET" && path.match(/^\/api\/d\/([a-f0-9]{16})$/);
      if (recordMatch) {
        const stored = diagramsOf(workDir).get(recordMatch[1]);
        if (!stored) return json(404, { error: "Diagram not found." });
        return json(200, stored);
      }

      return json(404, { error: `No route for ${method} ${path}.` });
    },
  };
}
