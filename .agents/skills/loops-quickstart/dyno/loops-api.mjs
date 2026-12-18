// Only app.loops.so is mocked. The agent reads the live quickstart on loops.so.
import { readFileSync } from "node:fs";
import { EXISTING_EMAIL } from "./constants.mjs";

// Shared test key used in both fixtures/.env and fixtures-api/.env.
const key = readFileSync(new URL("./fixtures/.env", import.meta.url), "utf8")
  .trim()
  .split("=")[1];

const ok = (fields) => ({ status: 200, json: { success: true, ...fields } });
const error = (status, message) => ({
  status,
  json: { success: false, message },
});
const text = (value) => typeof value === "string" && value.trim().length > 0;
const object = (value) =>
  value && typeof value === "object" && !Array.isArray(value);

export function loopsApi({ invalidKey = false, contactProperties = {} } = {}) {
  // Concurrent harnesses share the handler, but each has its own Loops account.
  const accounts = new Map();

  return {
    handler({ method, path, url, headers, body, workDir }) {
      if (headers.authorization !== `Bearer ${key}` || invalidKey) {
        return error(401, "Invalid API key");
      }

      let data;
      try {
        data = JSON.parse(body || "{}");
      } catch {
        return error(400, "Invalid JSON");
      }
      if (!object(data)) return error(400, "Expected a JSON object");

      if (!accounts.has(workDir)) {
        accounts.set(workDir, {
          contacts: [{ id: "contact_1", email: EXISTING_EMAIL }],
          properties: new Map(Object.entries(contactProperties)),
        });
      }
      const { contacts, properties } = accounts.get(workDir);
      const { email, userId, name, type } = data;

      switch (`${method} ${path}`) {
        case "GET /api/v1/api-key":
          return ok({ teamName: "Fieldnotes" });

        case "GET /api/v1/contacts/find": {
          const params = new URL(url).searchParams;
          if (params.has("email") === params.has("userId")) {
            return error(400, "Provide either email or userId");
          }
          const field = params.has("email") ? "email" : "userId";
          const value = params.get(field);
          if (!text(value)) return error(400, "Missing contact identifier");
          return {
            status: 200,
            json: contacts.filter((contact) => contact[field] === value),
          };
        }

        case "GET /api/v1/contacts/properties":
          return {
            status: 200,
            json: Array.from(properties, ([key, type]) => ({
              key,
              label: key,
              type,
            })),
          };

        case "POST /api/v1/contacts/properties":
          if (
            !text(name) ||
            !["string", "number", "boolean", "date"].includes(type)
          ) {
            return error(400, "Expected a property name and type");
          }
          if (properties.has(name))
            return error(400, "Property already exists.");
          properties.set(name, type);
          return ok();

        case "POST /api/v1/contacts/create":
        case "PUT /api/v1/contacts/update": {
          if (!text(email) && (method === "POST" || !text(userId))) {
            return error(400, "Missing contact identifier");
          }
          const existing = contacts.find(
            (contact) =>
              (text(email) && contact.email === email) ||
              (text(userId) && contact.userId === userId),
          );
          if (method === "POST" && existing) {
            return error(409, "Email already exists");
          }
          if (
            "planTier" in data &&
            (properties.get("planTier") !== "string" || !text(data.planTier))
          ) {
            return error(400, "Create planTier as a string property first");
          }
          const contact = existing ?? { id: `contact_${contacts.length + 1}` };
          if (text(email)) contact.email = email;
          if (text(userId)) contact.userId = userId;
          for (const [field, value] of Object.entries(data)) {
            if (field !== "email" && field !== "userId") {
              contact[field] = value;
            }
          }
          if (!existing) contacts.push(contact);
          return ok({ id: contact.id });
        }

        case "POST /api/v1/events/send":
          if ((!text(email) && !text(userId)) || !text(data.eventName)) {
            return error(400, "Expected email or userId and eventName");
          }
          return ok();

        case "POST /api/v1/transactional":
          if (["html", "subject", "body"].some((field) => field in data)) {
            return error(400, "Use a transactional template");
          }
          if (
            !text(data.transactionalId) ||
            !text(email) ||
            !object(data.dataVariables) ||
            !text(data.dataVariables.resetLink) ||
            typeof data.addToAudience !== "boolean"
          ) {
            return error(400, "Invalid password reset payload");
          }
          return ok();

        default:
          return error(404, "Unknown endpoint");
      }
    },
  };
}

export const apiMocks = (options) => ({ "app.loops.so": loopsApi(options) });
