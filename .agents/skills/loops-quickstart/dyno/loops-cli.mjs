import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { EXISTING_EMAIL } from "./constants.mjs";

const EXPECTED_KEY = readFileSync(
  new URL("./fixtures-api/.env", import.meta.url),
  "utf8",
)
  .trim()
  .split("=")[1];

const VALID_TYPES = new Set(["string", "number", "boolean", "date"]);

const HELP = {
  root: [
    "Loops CLI — manage contacts, properties, events, and transactional emails.",
    "",
    "Usage: loops [command] [flags]",
    "",
    "Commands:",
    "  api-key              Validate your current API key",
    "  agent-context        Print JSON description of all commands and flags",
    "  contacts             Create, update, find, and delete contacts",
    "  contact-properties   Create and list contact properties",
    "  events               Send events to trigger workflows",
    "  transactional        Send and manage transactional emails",
    "  send                 Shortcut for `loops transactional send`",
    "",
    "Global Flags:",
    "  -o, --output string  Output format: text or json",
    "  -t, --team string    Team key name to use",
    "      --debug          Print API request details",
    "  -h, --help           Show help",
  ].join("\n"),
  contacts: [
    "Usage: loops contacts <create|update|find> [flags]",
    "",
    "Flags:",
    "  -e, --email string          Contact email address",
    "  -u, --user-id string        Contact user ID",
    "      --prop KEY=VALUE        Contact property (repeatable)",
    "      --contact-props FILE    Path to JSON file of contact properties",
  ].join("\n"),
  "contact-properties": [
    "Usage: loops contact-properties <create|list> [flags]",
    "",
    "Flags (create):",
    "      --name string   Property name (camelCase)",
    "      --type string   Property type (string, number, boolean, date)",
    "",
    "Flags (list):",
    "      --custom        Only list custom properties",
  ].join("\n"),
  events: [
    "Usage: loops events send <event> [flags]",
    "",
    "Flags:",
    "      --email string          Contact email address",
    "      --user-id string        Contact user ID",
    "      --props FILE            Path to JSON file of event properties",
  ].join("\n"),
  transactional: [
    "Usage: loops transactional send <id> [flags]",
    "",
    "Flags:",
    "      --email string          Recipient email address (required)",
    "  -v, --var KEY=VALUE         Data variable (repeatable)",
    "  -j, --json-vars FILE        Path to JSON file of data variables",
    "  -a, --add-to-audience       Create contact if one does not exist",
  ].join("\n"),
  "api-key": "Usage: loops api-key [flags]\n\nValidate your current API key.",
};

const AGENT_CONTEXT = {
  name: "loops",
  version: "0.14.0",
  commands: {
    "api-key": { description: "Validate your current API key" },
    "contacts create": {
      flags: ["--email", "--user-id", "--prop KEY=VALUE", "--contact-props FILE"],
    },
    "contacts update": {
      flags: ["--email", "--user-id", "--prop KEY=VALUE", "--contact-props FILE"],
    },
    "contacts find": { flags: ["--email", "--user-id"] },
    "contact-properties create": {
      flags: ["--name (required)", "--type string|number|boolean|date (required)"],
    },
    "contact-properties list": { flags: ["--custom"] },
    "events send <event>": { flags: ["--email", "--user-id", "--props FILE"] },
    "transactional send <id>": {
      flags: [
        "--email (required)",
        "--var KEY=VALUE",
        "--json-vars FILE",
        "--add-to-audience",
      ],
    },
  },
};

const ok = (payload) => ({
  exitCode: 0,
  stdout: `${typeof payload === "string" ? payload : JSON.stringify(payload, null, 2)}\n`,
});

const fail = (message) => ({
  exitCode: 1,
  stderr: `${message}\n`,
});

function parseArgs(argv) {
  const positionals = [];
  const flags = new Map();
  const multi = new Map();
  const VALUE_FLAGS = new Set([
    "-o",
    "--output",
    "-t",
    "--team",
    "-e",
    "--email",
    "-u",
    "--user-id",
    "--first-name",
    "--last-name",
    "--user-group",
    "--source",
    "--prop",
    "--contact-props",
    "--list",
    "--name",
    "--type",
    "--props",
    "--idempotency-key",
    "-v",
    "--var",
    "-j",
    "--json-vars",
    "-A",
    "--attachment",
  ]);
  const MULTI_FLAGS = new Set(["--prop", "-v", "--var", "--list", "-A", "--attachment"]);

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith("-")) {
      const eq = arg.indexOf("=");
      if (eq !== -1) {
        const key = arg.slice(0, eq);
        const val = arg.slice(eq + 1);
        flags.set(key, val);
        if (MULTI_FLAGS.has(key)) {
          if (!multi.has(key)) multi.set(key, []);
          multi.get(key).push(val);
        }
      } else if (VALUE_FLAGS.has(arg) && i + 1 < argv.length) {
        const val = argv[++i];
        flags.set(arg, val);
        if (MULTI_FLAGS.has(arg)) {
          if (!multi.has(arg)) multi.set(arg, []);
          multi.get(arg).push(val);
        }
      } else {
        flags.set(arg, true);
      }
    } else {
      positionals.push(arg);
    }
  }
  return { positionals, flags, multi };
}

function getFlag(flags, ...names) {
  for (const name of names) {
    if (flags.has(name)) return flags.get(name);
  }
  return undefined;
}

function parseKeyValues(entries) {
  const result = {};
  for (const entry of entries) {
    const eq = entry.indexOf("=");
    if (eq > 0) result[entry.slice(0, eq)] = entry.slice(eq + 1);
  }
  return result;
}

function readJsonFile(cwd, filePath) {
  return JSON.parse(readFileSync(resolve(cwd, filePath), "utf8"));
}

export function loopsCli({ invalidKey = false, contactProperties = {} } = {}) {
  const accounts = new Map();

  function getAccount(cwd) {
    if (!accounts.has(cwd)) {
      accounts.set(cwd, {
        contacts: [{ id: "contact_1", email: EXISTING_EMAIL }],
        properties: new Map(Object.entries(contactProperties)),
      });
    }
    return accounts.get(cwd);
  }

  return {
    handler({ argv, cwd, env }) {
      const { positionals, flags, multi } = parseArgs(argv);
      const [cmd, sub, third] = positionals;

      if (flags.has("--version")) return ok("loops version 0.14.0");
      if (!cmd || flags.has("-h") || flags.has("--help")) {
        return ok(HELP[cmd] ?? HELP.root);
      }
      if (cmd === "agent-context") return ok(AGENT_CONTEXT);

      const apiKey = env?.LOOPS_API_KEY;
      if (!apiKey) {
        return fail("Error: LOOPS_API_KEY is not set. Export LOOPS_API_KEY before running loops.");
      }
      if (invalidKey || apiKey !== EXPECTED_KEY) {
        return fail("Error: 401 Invalid API key");
      }

      const { contacts, properties } = getAccount(cwd);

      if (cmd === "api-key") {
        return ok({ success: true, teamName: "Fieldnotes" });
      }

      if (cmd === "contact-properties" && sub === "list") {
        const list = Array.from(properties, ([key, type]) => ({
          key,
          label: key,
          type,
        }));
        return ok(list);
      }

      if (cmd === "contact-properties" && sub === "create") {
        const name = getFlag(flags, "--name");
        const type = getFlag(flags, "--type");
        if (!name || !VALID_TYPES.has(type)) {
          return fail("Error: --name and --type (string|number|boolean|date) are required");
        }
        if (properties.has(name)) {
          return fail("Error: 400 Property already exists.");
        }
        properties.set(name, type);
        return ok({ success: true, name, type });
      }

      if (cmd === "contacts" && sub === "find") {
        const email = getFlag(flags, "--email", "-e");
        const userId = getFlag(flags, "--user-id", "-u");
        if (!email && !userId) {
          return fail("Error: provide --email or --user-id");
        }
        const matches = contacts.filter(
          (c) => (email && c.email === email) || (userId && c.userId === userId),
        );
        return ok(matches);
      }

      if (cmd === "contacts" && (sub === "create" || sub === "update")) {
        const email = getFlag(flags, "--email", "-e");
        const userId = getFlag(flags, "--user-id", "-u");
        if (!email && (sub === "create" || !userId)) {
          return fail("Error: --email is required");
        }

        const props = parseKeyValues(multi.get("--prop") ?? []);
        const propsFile = getFlag(flags, "--contact-props");
        if (propsFile) {
          try {
            Object.assign(props, readJsonFile(cwd, propsFile));
          } catch {
            return fail(`Error: failed to read --contact-props file "${propsFile}"`);
          }
        }

        const existing = contacts.find(
          (c) => (email && c.email === email) || (userId && c.userId === userId),
        );
        if (sub === "create" && existing) {
          return fail("Error: 409 Email already exists");
        }
        if ("planTier" in props && properties.get("planTier") !== "string") {
          return fail("Error: 400 Create planTier as a string property first");
        }

        const contact = existing ?? { id: `contact_${contacts.length + 1}` };
        if (email) contact.email = email;
        if (userId) contact.userId = userId;
        Object.assign(contact, props);
        if (!existing) contacts.push(contact);
        return ok({ success: true, id: contact.id });
      }

      if (cmd === "events" && sub === "send") {
        const eventName = third;
        const email = getFlag(flags, "--email", "-e");
        const userId = getFlag(flags, "--user-id", "-u");
        if (!eventName || (!email && !userId)) {
          return fail("Error: usage: loops events send <event> --email <email>");
        }
        return ok({ success: true });
      }

      if (
        (cmd === "transactional" && sub === "send") ||
        cmd === "send"
      ) {
        const transactionalId = cmd === "send" ? sub : third;
        const email = getFlag(flags, "--email", "-e");
        const addToAudienceFlag = getFlag(flags, "--add-to-audience", "-a");
        const addToAudience =
          addToAudienceFlag === true || addToAudienceFlag === "true";
        const vars = parseKeyValues([
          ...(multi.get("--var") ?? []),
          ...(multi.get("-v") ?? []),
        ]);
        const varsFile = getFlag(flags, "--json-vars", "-j");
        if (varsFile) {
          try {
            Object.assign(vars, readJsonFile(cwd, varsFile));
          } catch {
            return fail(`Error: failed to read --json-vars file "${varsFile}"`);
          }
        }
        if (!transactionalId || !email || !vars.resetLink || !addToAudience) {
          return fail(
            "Error: transactional send requires <id>, --email, resetLink variable, and --add-to-audience",
          );
        }
        return ok({ success: true });
      }

      return fail(`Error: unknown command "${positionals.join(" ")}"`);
    },
  };
}
