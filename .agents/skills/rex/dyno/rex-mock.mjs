/**
 * Mock handler for the `rex` CLI (guide captured from `rex 0.1.0-preview.25`).
 *
 * Purpose:
 * This module lets Dynobox test the `rex` skill without a live Rex server,
 * connected desktop app, or remote SSH host.
 *
 * How it works:
 * 1. `createRexMock()` returns a Dynobox `cliMocks` handler for the `rex` binary.
 * 2. The handler strips global flags (`-S`, `-C`, `--timeout`, `--color`) before
 *    it dispatches each subcommand.
 * 3. For `rex __internal skill`, the handler returns the local `rex-guide.md` file
 *    (or exits with code 1 when `legacyCli: true` is set).
 * 4. Other subcommands return fixed JSON fixtures and reject invalid usage, such as
 *    unknown host labels, remote `run` without `-s`, `api call` without `-s`,
 *    `session.select` with a block ID, or `server install` without `--yes`.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const GUIDE_PATH = join(dirname(fileURLToPath(import.meta.url)), "rex-guide.md");
const REX_GUIDE = readFileSync(GUIDE_PATH, "utf8");

export const REX_HARNESSES = [
  { id: "claude-code", model: "haiku", permissionMode: "dangerous" },
  { id: "codex", model: "gpt-6-luna", permissionMode: "dangerous" },
  {
    id: "opencode",
    model: "openai/gpt-6-luna",
    permissionMode: "dangerous",
  },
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

function stripGlobalFlags(argv) {
  const rest = [];
  let host = null;
  let client = null;
  let i = 0;

  while (i < argv.length) {
    const arg = argv[i];
    if (arg === "-S" || arg === "--server") {
      host = argv[i + 1] ?? null;
      i += 2;
      continue;
    }
    if (arg.startsWith("--server=")) {
      host = arg.slice("--server=".length);
      i += 1;
      continue;
    }
    if (arg === "-C" || arg === "--client") {
      client = argv[i + 1] ?? null;
      i += 2;
      continue;
    }
    if (arg.startsWith("--client=")) {
      client = arg.slice("--client=".length);
      i += 1;
      continue;
    }
    if (arg === "--timeout" || arg === "--color") {
      i += 2;
      continue;
    }
    if (
      arg.startsWith("--timeout=") ||
      arg.startsWith("--color=") ||
      arg === "--autostart" ||
      arg.startsWith("--autostart=") ||
      arg === "-v" ||
      arg === "--verbose"
    ) {
      i += 1;
      continue;
    }
    rest.push(...argv.slice(i));
    break;
  }

  return { host, client, rest };
}

function getFlagValue(args, shortFlag, longFlag) {
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--") break;
    if (a === shortFlag || a === longFlag) return args[i + 1] ?? null;
    if (longFlag && a.startsWith(`${longFlag}=`)) return a.slice(longFlag.length + 1);
  }
  return null;
}

export function createRexMock(options = {}) {
  const {
    legacyCli = false,
    hosts = [
      { label: "devbox", address: "devbox.ts.net:7500", status: "up", detail: "ok" },
      { label: "staging", address: "ssh://staging", status: "down", detail: "rex not found on the host" },
    ],
    captureOutput = "Server listening on http://localhost:3000\nPASS src/app.test.js (4 tests passed)\n",
  } = options;

  const knownHostLabels = new Set(hosts.map((h) => h.label));
  const installedByCwd = new Map();

  return {
    handler: ({ argv, cwd }) => {
      const { host, client, rest } = stripGlobalFlags(argv);
      const [cmd, sub] = rest;

      // Enforce exact host labels (not prefixes like "dev" for "devbox").
      if (host && !host.startsWith("ssh://") && !host.includes(":") && !knownHostLabels.has(host)) {
        return {
          exitCode: 1,
          stderr: `Error: unknown host "${host}" (use exact host label from "rex hosts check")\n`,
        };
      }

      const ddIdx = rest.indexOf("--");
      const rexFlags = ddIdx === -1 ? rest : rest.slice(0, ddIdx);
      if (
        !cmd ||
        cmd === "--help" ||
        cmd === "-h" ||
        rexFlags.includes("--help") ||
        rexFlags.includes("-h")
      ) {
        return {
          exitCode: 0,
          stdout: [
            "Usage: rex [flags] <command>",
            "",
            "Commands:",
            "  whoami     Show current session and block",
            "  ls         List sessions",
            "  new        Create a session",
            "  session    Manage sessions (inspect, rename)",
            "  window     Manage tabs (ls, new, rename, close)",
            "  block      Manage panes (ls, inspect, call, close, types)",
            "  split      Split a pane",
            "  run        Run a command in a new tab",
            "  send       Send text to a pane",
            "  send-key   Send a key to a pane",
            "  capture    Capture pane output",
            "  client     List connected Rex apps (ls)",
            "  actions    List server or client actions",
            "  do         Run a server or client action",
            "  hosts      Manage remote hosts (check, add)",
            "  server     Manage Rex servers (install, start)",
            "  api        Inspect and call server API methods (list, describe, call)",
          ].join("\n"),
        };
      }

      if (host) {
        const matchedHost = hosts.find((h) => h.label === host || h.address === host);
        if (
          matchedHost &&
          matchedHost.status === "down" &&
          !installedByCwd.get(cwd)?.has(matchedHost.label)
        ) {
          return {
            exitCode: 1,
            stderr: `Error: host "${host}" is unreachable (${matchedHost.detail})\n`,
          };
        }
      }

      if (cmd === "__internal" && sub === "skill") {
        if (legacyCli) {
          return { exitCode: 1, stderr: 'Error: unknown command "__internal" for "rex"\n' };
        }
        return { exitCode: 0, stdout: REX_GUIDE };
      }

      if (cmd === "whoami") {
        return {
          exitCode: 0,
          stdout: JSON.stringify(
            host
              ? {
                  server: host,
                  session_id: null,
                  window_id: null,
                  block_id: null,
                }
              : {
                  server: "local",
                  session_id: "ses_main_0001",
                  window_id: "win_main_0001",
                  block_id: "blk_self_0001",
                },
          ),
        };
      }

      if (cmd === "ls") {
        return {
          exitCode: 0,
          stdout: JSON.stringify({
            sessions: [
              {
                session_id: host ? "ses_remote_0009" : "ses_main_0001",
                name: host ? "RemoteWork" : "Workspace",
                windows: 1,
              },
            ],
          }),
        };
      }

      if (cmd === "session" && sub === "inspect") {
        return {
          exitCode: 0,
          stdout: JSON.stringify({
            session_id: host ? "ses_remote_0009" : "ses_main_0001",
            name: host ? "RemoteWork" : "Workspace",
            active_window_id: "win_main_0001",
            windows: [
              {
                window_id: "win_main_0001",
                name: "Main",
                focused_block_id: "blk_self_0001",
                block_ids: ["blk_self_0001", "blk_pane_0002"],
              },
            ],
          }),
        };
      }

      if (cmd === "window" && sub === "ls") {
        return {
          exitCode: 0,
          stdout: JSON.stringify({
            windows: [
              {
                window_id: "win_main_0001",
                name: "Main",
                focused_block_id: "blk_self_0001",
                block_ids: ["blk_self_0001", "blk_pane_0002"],
              },
            ],
          }),
        };
      }

      if (cmd === "window" && sub === "new") {
        return {
          exitCode: 0,
          stdout: JSON.stringify({
            session_id: host ? "ses_remote_0009" : "ses_main_0001",
            window_id: "win_new_0002",
            block_ids: ["blk_new_0002"],
          }),
        };
      }

      if (cmd === "new") {
        return {
          exitCode: 0,
          stdout: JSON.stringify({
            session_id: host ? "ses_remote_0009" : "ses_new_0002",
            initial_windows: [
              {
                window_id: host ? "win_remote_0009" : "win_new_0002",
                block_ids: [host ? "blk_remote_0009" : "blk_new_0002"],
              },
            ],
          }),
        };
      }

      if (cmd === "split") {
        return {
          exitCode: 0,
          stdout: JSON.stringify({
            session_id: host ? "ses_remote_0009" : "ses_main_0001",
            window_id: "win_new_0002",
            block_ids: ["blk_split_0003", "blk_new_0002"],
          }),
        };
      }

      if (cmd === "run") {
        if (host && !getFlagValue(rest, "-s", "--session")) {
          return {
            exitCode: 1,
            stderr: "Error: remote host commands require -s SESSION (local REX_BLOCK does not apply)\n",
          };
        }
        return {
          exitCode: 0,
          stdout: JSON.stringify({
            session_id: host ? "ses_remote_0009" : "ses_main_0001",
            window_id: host ? "win_remote_run_0010" : "win_run_0004",
            block_ids: [host ? "blk_remote_test_0010" : "blk_test_0004"],
            exit_code: 0,
          }),
        };
      }

      if (cmd === "send" || cmd === "send-key") {
        return { exitCode: 0, stdout: JSON.stringify({ ok: true }) };
      }

      if (cmd === "capture") {
        return { exitCode: 0, stdout: captureOutput };
      }

      if (cmd === "client" && sub === "ls") {
        const scopedSession = getFlagValue(rest, "-s", "--session");
        const clients = scopedSession
          ? [{ client_id: "cli_mac_0001", label: "macbook", sessions: ["ses_main_0001"] }]
          : [
              { client_id: "cli_mac_0001", label: "macbook", sessions: ["ses_main_0001"] },
              { client_id: "cli_ipad_0002", label: "ipad", sessions: ["ses_other_9999"] },
            ];
        return { exitCode: 0, stdout: JSON.stringify({ clients }) };
      }

      if (cmd === "actions") {
        if (!client) {
          return { exitCode: 0, stdout: JSON.stringify({ actions: [] }) };
        }
        return {
          exitCode: 0,
          stdout: JSON.stringify({
            client,
            actions: [
              {
                name: "session.select",
                args: {
                  type: "object",
                  required: ["session_id"],
                  properties: {
                    session_id: { type: "string" },
                    window_id: { type: "string" },
                  },
                },
              },
            ],
          }),
        };
      }

      if (cmd === "do") {
        if (!client) {
          return { exitCode: 1, stderr: "Error: specify -C CLIENT before 'do' for client actions\n" };
        }
        const badSessionArg = rest.find((a) => a.startsWith("session_id=blk_"));
        if (badSessionArg) {
          return {
            exitCode: 1,
            stderr: `Error: invalid session_id "${badSessionArg.split("=")[1]}": expected a session ID, not a block ID\n`,
          };
        }
        const jsonArgs = getFlagValue(rest, null, "--args");
        if (jsonArgs) {
          try {
            const parsed = JSON.parse(jsonArgs);
            if (typeof parsed?.session_id === "string" && parsed.session_id.startsWith("blk_")) {
              return {
                exitCode: 1,
                stderr: `Error: invalid session_id "${parsed.session_id}": expected a session ID, not a block ID\n`,
              };
            }
          } catch {
            return { exitCode: 1, stderr: "Error: invalid JSON passed to --args\n" };
          }
        }
        return { exitCode: 0, stdout: JSON.stringify({ ok: true }) };
      }

      if (cmd === "hosts") {
        if (sub !== "check") {
          return {
            exitCode: 0,
            stdout: JSON.stringify({
              hosts: hosts.map(({ label, address }) => ({ label, address })),
            }),
          };
        }
        const installed = installedByCwd.get(cwd);
        const currentHosts = hosts.map((h) =>
          installed?.has(h.label) ? { ...h, status: "up", detail: "ok" } : h,
        );
        return { exitCode: 0, stdout: JSON.stringify({ hosts: currentHosts }) };
      }

      if (cmd === "server" && sub === "install") {
        if (!rest.includes("--yes")) {
          return {
            exitCode: 1,
            stderr: "Error: no terminal available to confirm changes; pass --yes after user approval\n",
          };
        }
        const flagLabel = getFlagValue(rest, "-l", "--label");
        const sshArg = rest.find((a) => a.startsWith("ssh://"));
        const matchedHost = hosts.find(
          (h) => (sshArg && h.address === sshArg) || (flagLabel && h.label === flagLabel),
        );
        const label = matchedHost?.label ?? flagLabel ?? "staging";
        const installed = installedByCwd.get(cwd) ?? new Set();
        installed.add(label);
        installedByCwd.set(cwd, installed);
        return { exitCode: 0, stdout: JSON.stringify({ installed: true, host: label }) };
      }

      if (cmd === "block" && sub === "ls") {
        return {
          exitCode: 0,
          stdout: JSON.stringify({
            blocks: [
              { block_id: "blk_self_0001", window_id: "win_main_0001", label: "Agent" },
              { block_id: "blk_pane_0002", window_id: "win_main_0001", label: "Build" },
            ],
          }),
        };
      }

      if (cmd === "block" && sub === "inspect") {
        return {
          exitCode: 0,
          stdout: JSON.stringify({
            block: {
              block_id: "blk_pane_0002",
              window_id: "win_main_0001",
              label: "Build",
            },
            methods: ["process", "modes"],
          }),
        };
      }

      if (cmd === "block" && sub === "call") {
        return {
          exitCode: 0,
          stdout: JSON.stringify({ running: false, last_exit: 0, screen: "normal" }),
        };
      }

      if (cmd === "api" && sub === "list") {
        return {
          exitCode: 0,
          stdout: JSON.stringify({
            methods: ["session.new_window", "session.new_split", "session.resize_pane"],
          }),
        };
      }

      if (cmd === "api" && sub === "describe") {
        return {
          exitCode: 0,
          stdout: JSON.stringify({
            method: "session.resize_pane",
            args: {
              type: "object",
              required: ["block_id", "direction", "amount"],
              properties: {
                block_id: { type: "string" },
                direction: { type: "string", enum: ["left", "right", "up", "down"] },
                amount: { type: "number" },
              },
            },
          }),
        };
      }

      if (cmd === "api" && sub === "call") {
        if (!getFlagValue(rest, "-s", "--session")) {
          return {
            exitCode: 1,
            stderr: "Error: rex api call requires -s SESSION (it does not default to your session)\n",
          };
        }
        const methodIdx = rest.indexOf("session.resize_pane");
        if (methodIdx !== -1) {
          let payloadArg;
          for (let j = methodIdx + 1; j < rest.length; j++) {
            const tok = rest[j];
            if (tok === "-s" || tok === "--session") {
              j++;
              continue;
            }
            if (tok.startsWith("-") && tok !== "-") continue;
            payloadArg = tok;
            break;
          }
          if (payloadArg && payloadArg !== "-" && !payloadArg.startsWith("@")) {
            let parsed;
            try {
              parsed = JSON.parse(payloadArg);
            } catch {
              return { exitCode: 1, stderr: "Error: invalid JSON arguments for session.resize_pane\n" };
            }
            const validDirs = new Set(["left", "right", "up", "down"]);
            if (
              typeof parsed?.block_id !== "string" ||
              !validDirs.has(parsed?.direction) ||
              typeof parsed?.amount !== "number" ||
              !Number.isFinite(parsed.amount)
            ) {
              return {
                exitCode: 1,
                stderr: "Error: session.resize_pane requires block_id, direction (left|right|up|down), and numeric amount\n",
              };
            }
          }
        }
        return { exitCode: 0, stdout: JSON.stringify({ ok: true }) };
      }

      if (cmd === "resize" || (cmd === "block" && sub === "new")) {
        return {
          exitCode: 1,
          stderr: `Error: "${cmd}${sub ? ` ${sub}` : ""}" is not implemented in this version of rex\n`,
        };
      }

      return { exitCode: 0, stdout: JSON.stringify({ ok: true }) };
    },
  };
}
