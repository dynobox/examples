---
name: diagram-bhk-dev
description: >
  Publish Mermaid diagrams to diagram.bhk.dev and return a permanent,
  shareable viewer URL. Activate when the user asks to render, publish, host,
  store, or share a Mermaid diagram, or mentions diagram.bhk.dev, /api/render,
  or /d/{hash}.
---

# diagram.bhk.dev

Content-addressed Mermaid diagram hosting with permanent viewer URLs. Public API — no authentication or payment required.

## API Contract

### Publish

- **Endpoint**: `POST https://diagram.bhk.dev/api/render`
- **Headers**: `Content-Type: application/json`
- **Request body**:

```json
{
  "code": "graph TD\n  A[Start] --> B[End]",
  "type": "mermaid"
}
```

- **Success response (`200` / `201`)**:

```json
{
  "hash": "a1b2c3d4e5f6a7b8",
  "type": "mermaid",
  "url": "https://diagram.bhk.dev/d/a1b2c3d4e5f6a7b8",
  "raw": "https://diagram.bhk.dev/api/d/a1b2c3d4e5f6a7b8/raw",
  "cached": false
}
```

### Read Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `https://diagram.bhk.dev/d/{hash}` | Interactive browser viewer (zoom/pan, source, SVG/PNG export) |
| `GET` | `https://diagram.bhk.dev/api/d/{hash}` | JSON diagram record |
| `GET` | `https://diagram.bhk.dev/api/d/{hash}/raw` | Raw Mermaid source (`text/plain`) |
| `GET` | `https://diagram.bhk.dev/api/health` | Service health check |

## Publish a Diagram

Inline single-line example:

```bash
curl -sS -X POST \
  -H 'Content-Type: application/json' \
  -d '{"code":"graph TD; A-->B;","type":"mermaid"}' \
  https://diagram.bhk.dev/api/render
```

Multiline diagrams (recommended — avoids JSON escaping errors):

```bash
jq -Rs '{code: ., type: "mermaid"}' <<'EOF' | curl -sS -X POST \
  -H 'Content-Type: application/json' \
  --data-binary @- \
  https://diagram.bhk.dev/api/render
graph TD
  A[Start] --> B[End]
EOF
```

## Invariants

1. **Direct endpoint only**: Publish exclusively via `POST https://diagram.bhk.dev/api/render` with `Content-Type: application/json`. Do not perform auth or payment flows.
2. **Strict payload schema**: Always send `{"code": "<mermaid>", "type": "mermaid"}`. `code` must be non-empty, valid Mermaid syntax, and at most `50,000` characters. Properly JSON-escape all newlines and quotes.
3. **No fabricated hashes or URLs**: Never guess, precompute, or invent `hash`, `url`, or `raw`. Always parse and return the exact values from a successful `200`/`201` API response.
4. **Deterministic content addressing**: Hashes are 16-character lowercase hexadecimal strings (`^[a-f0-9]{16}$`). Submitting identical `code` returns the same `hash` with `cached: true`.
5. **User response contract**: Present the returned `url` as the primary result. Include `hash` and `raw` when helpful. Never report a diagram as published unless the HTTP request succeeded.
6. **Failure handling**: On any non-2xx response or network error, surface the HTTP status and error message instead of returning a placeholder URL. If input fails validation or exceeds `50,000` characters, fix or shorten the Mermaid source before retrying.

## References

- OpenAPI: `https://diagram.bhk.dev/openapi.json`
- Health: `https://diagram.bhk.dev/api/health`
- LLMs index: `https://diagram.bhk.dev/llms.txt`
