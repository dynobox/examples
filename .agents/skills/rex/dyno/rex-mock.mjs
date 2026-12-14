/**
 * Mock handler for the `rex` CLI (guide captured from `rex 1.0.1`).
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
 * 4. Subcommand `--help`, `api describe`, `capture`, and session/window state are
 *    modeled per job (`cwd`) so agents get accurate responses across calls.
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

const okJson = (data) => ({ exitCode: 0, stdout: JSON.stringify(data) });
const err = (msg) => ({ exitCode: 1, stderr: `${msg}\n` });

const MAIN_WINDOW = {
  window_id: "win_main_0001",
  name: "Main",
  focused_block_id: "blk_self_0001",
  block_ids: ["blk_self_0001", "blk_pane_0002"],
};

const TOP_LEVEL_HELP = [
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
].join("\n");

const SUBCOMMAND_HELP = {
  window: [
    "Usage: rex window <command> [flags]",
    "",
    "Commands:",
    "  ls      List tabs in a session",
    "  new     Open a new tab in a session",
    "  rename  Rename a tab",
    "  close   Close a tab",
  ].join("\n"),
  "window ls": [
    "Usage: rex window ls [flags]",
    "",
    "Flags:",
    "  -s, --session SESSION  target session ID or name",
    "      --json             output JSON",
  ].join("\n"),
  "window new": [
    "Usage: rex window new [NAME] [flags] [-- COMMAND [ARGS...]]",
    "",
    "Flags:",
    "  -s, --session SESSION  target session ID or name",
    "  -c, --cwd DIR          working directory for the new tab",
    "      --focus            focus the new tab (default true; pass --focus=false for background)",
    "      --keep-open        keep the tab open after the command exits",
    "      --wait             wait for the command to exit",
    "      --env NAME[=VAL]   set or copy an environment variable",
    "      --shell MODE       shell mode (login or none)",
    "      --json             output JSON",
  ].join("\n"),
  run: [
    "Usage: rex run [flags] -- COMMAND [ARGS...]",
    "",
    "Flags:",
    "  -s, --session SESSION  target session ID or name",
    "  -b, --block BLOCK      target block when using --split",
    "  -c, --cwd DIR          working directory for the command",
    "      --label NAME       label for the new tab or pane",
    "      --split[=DIR]      open as a split pane (right, left, above, below)",
    "      --ratio PERCENT    split size percentage",
    "      --focus            focus the new tab or pane (default true; pass --focus=false for background)",
    "      --keep-open        keep the pane open after the command exits",
    "      --wait             wait for the command to finish and return its exit code",
    "      --env NAME[=VAL]   set or copy an environment variable",
    "      --json             output JSON",
  ].join("\n"),
  split: [
    "Usage: rex split [flags] [-- COMMAND [ARGS...]]",
    "",
    "Flags:",
    "  -b, --block BLOCK      block to split (defaults to focused block)",
    "  -c, --cwd DIR          working directory for the new pane",
    "      --split DIR        placement direction: right, left, above, below (default right)",
    "      --ratio PERCENT    percentage of the split given to the new pane",
    "      --label NAME       label for the new pane",
    "      --focus            focus the new pane (default true; pass --focus=false to keep focus)",
    "      --keep-open        keep the pane open after the command exits",
    "      --wait             wait for the command to exit",
    "      --env NAME[=VAL]   set or copy an environment variable",
    "      --json             output JSON",
  ].join("\n"),
  new: [
    "Usage: rex new [NAME] [flags] [-- COMMAND [ARGS...]]",
    "",
    "Flags:",
    "  -c, --cwd DIR          working directory for the initial tab",
    "      --json             output JSON",
  ].join("\n"),
  send: [
    "Usage: rex send [BLOCK] TEXT [flags]",
    "",
    "Flags:",
    "  -b, --block BLOCK      target terminal block ID",
    "      --json             output JSON",
  ].join("\n"),
  "send-key": [
    "Usage: rex send-key [BLOCK] KEY [flags]",
    "",
    "Flags:",
    "  -b, --block BLOCK      target terminal block ID",
    "      --json             output JSON",
  ].join("\n"),
  capture: [
    "Usage: rex capture [BLOCK] [flags]",
    "",
    "Flags:",
    "  -b, --block BLOCK      target terminal block ID",
    "      --lines N          number of lines to capture",
    "      --json             output JSON",
  ].join("\n"),
  hosts: [
    "Usage: rex hosts [command] [flags]",
    "",
    "Commands:",
    "  check   Check reachability and server status for configured hosts",
    "  add     Add a host label and address",
    "",
    "Flags:",
    "      --json             output JSON",
  ].join("\n"),
  "hosts check": [
    "Usage: rex hosts check [HOST] [flags]",
    "",
    "Flags:",
    "      --json             output JSON",
  ].join("\n"),
  server: [
    "Usage: rex server <command> [flags]",
    "",
    "Commands:",
    "  install   Install and start Rex server on a remote SSH host",
    "  start     Start the local Rex server",
    "  status    Show server status",
  ].join("\n"),
  "server install": [
    "Usage: rex server install [flags] ssh://HOST",
    "",
    "Flags:",
    "  -l, --label LABEL      host label to register",
    "      --yes              confirm non-interactive installation (ask user first)",
    "      --json             output JSON",
  ].join("\n"),
  api: [
    "Usage: rex api <command> [flags]",
    "",
    "Commands:",
    "  list      List available server API methods",
    "  describe  Print the JSON argument schema for an API method",
    "  call      Call a server API method (requires -s SESSION)",
  ].join("\n"),
  "api list": [
    "Usage: rex api list [flags]",
    "",
    "Flags:",
    "      --json             output JSON",
  ].join("\n"),
  "api describe": [
    "Usage: rex api describe METHOD [flags]",
    "",
    "Flags:",
    "      --json             output JSON",
  ].join("\n"),
  "api call": [
    "Usage: rex api call -s SESSION METHOD [JSON_ARGS]",
    "",
    "Flags:",
    "  -s, --session SESSION  target session ID (required)",
    "      --json             output JSON",
  ].join("\n"),
  do: [
    "Usage: rex [-C CLIENT] do ACTION [KEY=VALUE ...] [--args JSON]",
    "",
    "Flags:",
    "      --args JSON        pass action arguments as a JSON object",
    "      --json             output JSON",
  ].join("\n"),
  client: [
    "Usage: rex client <command> [flags]",
    "",
    "Commands:",
    "  ls      List connected Rex apps",
  ].join("\n"),
  "client ls": [
    "Usage: rex client ls [flags]",
    "",
    "Flags:",
    "  -s, --session SESSION  filter clients showing SESSION",
    "      --json             output JSON",
  ].join("\n"),
  actions: [
    "Usage: rex [-C CLIENT] actions [flags]",
    "",
    "Flags:",
    "      --json             output JSON",
  ].join("\n"),
  session: [
    "Usage: rex session <command> [flags]",
    "",
    "Commands:",
    "  inspect  Show session metadata and open windows",
    "  rename   Rename a session",
  ].join("\n"),
  "session inspect": [
    "Usage: rex session inspect [flags]",
    "",
    "Flags:",
    "  -s, --session SESSION  target session ID or name",
    "      --json             output JSON",
  ].join("\n"),
  block: [
    "Usage: rex block <command> [flags]",
    "",
    "Commands:",
    "  ls       List panes in a session or window",
    "  inspect  Inspect pane metadata and supported methods",
    "  call     Call a block method",
    "  close    Close a pane",
  ].join("\n"),
};

const API_SCHEMAS = {
  "session.new_window": {
    type: "object",
    properties: {
      name: { type: "string" },
      command: { type: "array", items: { type: "string" } },
      cwd: { type: "string" },
      focus: { type: "boolean" },
      keep_open: { type: "boolean" },
    },
  },
  "session.new_split": {
    type: "object",
    required: ["block_id"],
    properties: {
      block_id: { type: "string" },
      direction: { type: "string", enum: ["right", "left", "above", "below"] },
      ratio: { type: "number" },
      command: { type: "array", items: { type: "string" } },
      focus: { type: "boolean" },
      keep_open: { type: "boolean" },
    },
  },
  "session.resize_pane": {
    type: "object",
    required: ["block_id", "direction", "amount"],
    properties: {
      block_id: { type: "string" },
      direction: { type: "string", enum: ["left", "right", "up", "down"] },
      amount: { type: "number" },
    },
  },
};

function stripGlobalFlags(argv) {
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
    break;
  }

  return { host, client, rest: argv.slice(i) };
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

function firstPositional(args, startIndex, valueFlags = new Set()) {
  for (let i = startIndex; i < args.length; i++) {
    const a = args[i];
    if (a === "--") break;
    if (valueFlags.has(a)) {
      i++;
      continue;
    }
    if (a.startsWith("-")) continue;
    return a;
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
    captureOutput,
  } = options;

  const knownHostLabels = new Set(hosts.map((h) => h.label));
  const stateByCwd = new Map();

  function getState(cwd) {
    let state = stateByCwd.get(cwd);
    if (!state) {
      state = {
        installed: new Set(),
        sentBlocks: new Set(),
        runBlocks: new Set(["blk_test_0004", "blk_remote_test_0010"]),
        shellBlocks: new Set(["blk_new_0002"]),
        localSessions: [
          {
            session_id: "ses_main_0001",
            name: "Workspace",
            windows: [{ ...MAIN_WINDOW, block_ids: [...MAIN_WINDOW.block_ids] }],
          },
        ],
        remoteSessionsByHost: new Map(),
        nextLocalSessionSeq: 2,
        nextRemoteSessionSeq: 11,
        nextLocalWindowSeq: 2,
        nextLocalRunSeq: 4,
        nextRemoteRunSeq: 10,
      };
      stateByCwd.set(cwd, state);
    }
    return state;
  }

  function getSessions(state, host) {
    if (!host) return state.localSessions;
    let sessions = state.remoteSessionsByHost.get(host);
    if (!sessions) {
      sessions = [
        {
          session_id: "ses_remote_0009",
          name: "RemoteWork",
          windows: [
            {
              window_id: "win_remote_0001",
              name: "Main",
              focused_block_id: "blk_remote_0001",
              block_ids: ["blk_remote_0001"],
            },
          ],
        },
      ];
      state.remoteSessionsByHost.set(host, sessions);
    }
    return sessions;
  }

  function findSession(state, host, requestedId) {
    const sessions = getSessions(state, host);
    if (requestedId) {
      return sessions.find((s) => s.session_id === requestedId || s.name === requestedId) ?? sessions[0];
    }
    return sessions[0];
  }

  return {
    handler: ({ argv, cwd }) => {
      const { host, client, rest } = stripGlobalFlags(argv);
      const [cmd, sub] = rest;

      // Enforce exact host labels (not prefixes like "dev" for "devbox").
      if (host && !host.startsWith("ssh://") && !host.includes(":") && !knownHostLabels.has(host)) {
        return err(`Error: unknown host "${host}" (use exact host label from "rex hosts check")`);
      }

      const ddIdx = rest.indexOf("--");
      const rexFlags = ddIdx === -1 ? rest : rest.slice(0, ddIdx);
      if (!cmd || rexFlags.includes("--help") || rexFlags.includes("-h")) {
        const subKey = sub && !sub.startsWith("-") ? `${cmd} ${sub}` : null;
        const helpText =
          (subKey && SUBCOMMAND_HELP[subKey]) ||
          (cmd && !cmd.startsWith("-") && SUBCOMMAND_HELP[cmd]) ||
          TOP_LEVEL_HELP;
        return { exitCode: 0, stdout: `${helpText}\n` };
      }

      const state = getState(cwd);

      if (host) {
        const matchedHost = hosts.find((h) => h.label === host || h.address === host);
        if (
          matchedHost &&
          matchedHost.status === "down" &&
          !state.installed.has(matchedHost.label)
        ) {
          return err(`Error: host "${host}" is unreachable (${matchedHost.detail})`);
        }
      }

      const defaultSessionId = host ? "ses_remote_0009" : "ses_main_0001";

      if (cmd === "__internal" && sub === "skill") {
        if (legacyCli) {
          return err('Error: unknown command "__internal" for "rex"');
        }
        return { exitCode: 0, stdout: REX_GUIDE };
      }

      if (cmd === "whoami") {
        return okJson(
          host
            ? { server: host, session_id: null, window_id: null, block_id: null }
            : {
                server: "local",
                session_id: "ses_main_0001",
                window_id: "win_main_0001",
                block_id: "blk_self_0001",
              },
        );
      }

      if (cmd === "ls") {
        const sessions = getSessions(state, host);
        return okJson({
          sessions: sessions.map((s) => ({
            session_id: s.session_id,
            name: s.name,
            windows: s.windows.length,
          })),
        });
      }

      if (cmd === "session" && sub === "inspect") {
        const session = findSession(state, host, getFlagValue(rest, "-s", "--session"));
        return okJson({
          session_id: session.session_id,
          name: session.name,
          active_window_id: session.windows[0]?.window_id ?? "win_main_0001",
          windows: session.windows,
        });
      }

      if (cmd === "window" && sub === "ls") {
        const session = findSession(state, host, getFlagValue(rest, "-s", "--session"));
        return okJson({ windows: session.windows });
      }

      if (cmd === "window" && sub === "new") {
        const requestedSession = getFlagValue(rest, "-s", "--session");
        const session = findSession(state, host, requestedSession);
        const seq = state.nextLocalWindowSeq++;
        const suffix = String(seq).padStart(4, "0");
        const windowId = host ? `win_remote_new_${suffix}` : `win_new_${suffix}`;
        const blockId = host ? `blk_remote_new_${suffix}` : `blk_new_${suffix}`;
        const name =
          firstPositional(rest, 2, new Set(["-s", "--session", "-c", "--cwd", "--env", "--shell", "--label"])) ??
          getFlagValue(rest, null, "--label") ??
          "Window";

        state.shellBlocks.add(blockId);
        session.windows.push({
          window_id: windowId,
          name,
          focused_block_id: blockId,
          block_ids: [blockId],
        });

        return okJson({
          session_id: session.session_id,
          window_id: windowId,
          block_ids: [blockId],
        });
      }

      if (cmd === "new") {
        const sessions = getSessions(state, host);
        const name =
          firstPositional(rest, 1, new Set(["-c", "--cwd", "--env", "--shell"])) ??
          (host ? "RemoteSession" : "NewSession");
        const seq = host ? state.nextRemoteSessionSeq++ : state.nextLocalSessionSeq++;
        const suffix = String(seq).padStart(4, "0");
        const newSessionId = host ? `ses_remote_new_${suffix}` : `ses_new_${suffix}`;
        const windowId = host ? `win_remote_new_${suffix}` : `win_new_${suffix}`;
        const blockId = host ? `blk_remote_new_${suffix}` : `blk_new_${suffix}`;

        state.shellBlocks.add(blockId);
        sessions.push({
          session_id: newSessionId,
          name,
          windows: [
            {
              window_id: windowId,
              name: "Main",
              focused_block_id: blockId,
              block_ids: [blockId],
            },
          ],
        });

        return okJson({
          session_id: newSessionId,
          initial_windows: [
            {
              window_id: windowId,
              block_ids: [blockId],
            },
          ],
        });
      }

      if (cmd === "split") {
        return okJson({
          session_id: defaultSessionId,
          window_id: "win_new_0002",
          block_ids: ["blk_split_0003", "blk_new_0002"],
        });
      }

      if (cmd === "run") {
        const requestedSession = getFlagValue(rest, "-s", "--session");
        if (host && !requestedSession) {
          return err("Error: remote host commands require -s SESSION (local REX_BLOCK does not apply)");
        }
        const session = findSession(state, host, requestedSession);
        const targetSessionId = requestedSession ?? session.session_id;
        const seq = host ? state.nextRemoteRunSeq++ : state.nextLocalRunSeq++;
        const suffix = String(seq).padStart(4, "0");
        const windowId = host ? `win_remote_run_${suffix}` : `win_run_${suffix}`;
        const blockId = host ? `blk_remote_test_${suffix}` : `blk_test_${suffix}`;
        const label = getFlagValue(rest, null, "--label") ?? "Run";
        const isSplit = rexFlags.some((f) => f === "--split" || f.startsWith("--split="));

        state.runBlocks.add(blockId);
        if (!isSplit && session.session_id === targetSessionId) {
          session.windows.push({
            window_id: windowId,
            name: label,
            focused_block_id: blockId,
            block_ids: [blockId],
          });
        }

        return okJson({
          session_id: targetSessionId,
          window_id: windowId,
          block_ids: [blockId],
          exit_code: 0,
        });
      }

      if (cmd === "send" || cmd === "send-key") {
        const targetBlock =
          getFlagValue(rest, "-b", "--block") ??
          firstPositional(rest, 1, new Set(["-b", "--block"]));
        if (cmd === "send" && targetBlock) {
          state.sentBlocks.add(targetBlock);
        }
        return okJson({ ok: true });
      }

      if (cmd === "capture") {
        if (captureOutput !== undefined) {
          return { exitCode: 0, stdout: captureOutput };
        }
        const targetBlock =
          getFlagValue(rest, "-b", "--block") ??
          firstPositional(rest, 1, new Set(["-b", "--block", "--lines"]));
        if (targetBlock && state.runBlocks.has(targetBlock)) {
          return { exitCode: 0, stdout: "PASS src/app.test.js (4 tests passed)\n" };
        }
        if (targetBlock && state.shellBlocks.has(targetBlock)) {
          return {
            exitCode: 0,
            stdout: state.sentBlocks.has(targetBlock)
              ? "Server listening on http://localhost:3000\n"
              : "$ \n",
          };
        }
        return { exitCode: 0, stdout: "$ \n" };
      }

      if (cmd === "client" && sub === "ls") {
        const scopedSession = getFlagValue(rest, "-s", "--session");
        const clients = scopedSession
          ? [{ client_id: "cli_mac_0001", label: "macbook", sessions: ["ses_main_0001"] }]
          : [
              { client_id: "cli_mac_0001", label: "macbook", sessions: ["ses_main_0001"] },
              { client_id: "cli_ipad_0002", label: "ipad", sessions: ["ses_other_9999"] },
            ];
        return okJson({ clients });
      }

      if (cmd === "actions") {
        if (!client) return okJson({ actions: [] });
        return okJson({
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
        });
      }

      if (cmd === "do") {
        if (!client) {
          return err("Error: specify -C CLIENT before 'do' for client actions");
        }
        let sessionIdArg = rest
          .find((a) => a.startsWith("session_id="))
          ?.slice("session_id=".length);
        const jsonArgs = getFlagValue(rest, null, "--args");
        if (jsonArgs) {
          try {
            const parsed = JSON.parse(jsonArgs);
            sessionIdArg ??= parsed?.session_id;
          } catch {
            return err("Error: invalid JSON passed to --args");
          }
        }
        if (typeof sessionIdArg === "string" && sessionIdArg.startsWith("blk_")) {
          return err(`Error: invalid session_id "${sessionIdArg}": expected a session ID, not a block ID`);
        }
        return okJson({ ok: true });
      }

      if (cmd === "hosts") {
        if (sub !== "check") {
          return okJson({
            hosts: hosts.map(({ label, address }) => ({ label, address })),
          });
        }
        const currentHosts = hosts.map((h) =>
          state.installed.has(h.label) ? { ...h, status: "up", detail: "ok" } : h,
        );
        return okJson({ hosts: currentHosts });
      }

      if (cmd === "server" && sub === "install") {
        if (!rest.includes("--yes")) {
          return err("Error: no terminal available to confirm changes; pass --yes after user approval");
        }
        const flagLabel = getFlagValue(rest, "-l", "--label");
        const sshArg = rest.find((a) => a.startsWith("ssh://"));
        const matchedHost = hosts.find(
          (h) => (sshArg && h.address === sshArg) || (flagLabel && h.label === flagLabel),
        );
        const label = matchedHost?.label ?? flagLabel ?? "staging";
        state.installed.add(label);
        return okJson({ installed: true, host: label });
      }

      if (cmd === "block" && sub === "ls") {
        return okJson({
          blocks: [
            { block_id: "blk_self_0001", window_id: "win_main_0001", label: "Agent" },
            { block_id: "blk_pane_0002", window_id: "win_main_0001", label: "Build" },
          ],
        });
      }

      if (cmd === "block" && sub === "inspect") {
        return okJson({
          block: {
            block_id: "blk_pane_0002",
            window_id: "win_main_0001",
            label: "Build",
          },
          methods: ["process", "modes"],
        });
      }

      if (cmd === "block" && sub === "call") {
        return okJson({ running: false, last_exit: 0, screen: "normal" });
      }

      if (cmd === "api" && sub === "list") {
        return okJson({
          methods: Object.keys(API_SCHEMAS),
        });
      }

      if (cmd === "api" && sub === "describe") {
        const method = firstPositional(rest, 2);
        if (!method) {
          return err("Error: rex api describe requires a method name");
        }
        const schema = API_SCHEMAS[method];
        if (!schema) {
          return err(`Error: unknown API method "${method}"`);
        }
        return okJson({ method, args: schema });
      }

      if (cmd === "api" && sub === "call") {
        if (!getFlagValue(rest, "-s", "--session")) {
          return err("Error: rex api call requires -s SESSION (it does not default to your session)");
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
          if (!payloadArg) {
            return err("Error: session.resize_pane requires JSON arguments");
          }
          if (payloadArg !== "-" && !payloadArg.startsWith("@")) {
            let parsed;
            try {
              parsed = JSON.parse(payloadArg);
            } catch {
              return err("Error: invalid JSON arguments for session.resize_pane");
            }
            const validDirs = new Set(["left", "right", "up", "down"]);
            if (
              typeof parsed?.block_id !== "string" ||
              !validDirs.has(parsed?.direction) ||
              typeof parsed?.amount !== "number" ||
              !Number.isFinite(parsed.amount)
            ) {
              return err("Error: session.resize_pane requires block_id, direction (left|right|up|down), and numeric amount");
            }
          }
        }
        return okJson({ ok: true });
      }

      if (cmd === "resize" || (cmd === "block" && sub === "new")) {
        return err(`Error: "${cmd}${sub ? ` ${sub}` : ""}" is not implemented in this version of rex`);
      }

      return okJson({ ok: true });
    },
  };
}
