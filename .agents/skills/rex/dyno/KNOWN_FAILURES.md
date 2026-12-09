# Known Failures — `rex` Dyno Suite

Running log of observed harness/model failures and root causes while iterating on the `rex` dyno suite.

## `antigravity` (`gemini-4-hydrogen-low`)

- **Affected:**
  - `rex-panes-and-diffs.dyno.mjs` (`opens-jj-diff-tab`, `opens-git-diff-tab`, `splits-nvim-and-top-preserving-focus`)
  - `rex-devserver-and-tests.dyno.mjs` (`starts-dev-server-in-shell`, `runs-tests-with-wait-and-capture`)
  - `rex-remote-hosts.dyno.mjs` (`server-install-confirms-then-installs`, `server-install-respects-refusal`)
- **Root cause:** `rex __internal skill --feature-session-naming=false` prints ~31.4 KB to stdout. Antigravity's `run_command` tool truncates the middle ~21.5 KB (cutting out `## Build commands`, `## Common requests`, `## Control Rex apps`, and `## Work on other machines`) and saves the full output to an `output.txt` file. `gemini-4-hydrogen-low` does not follow up with `read_file` on that file, so it never sees flags like `--keep-open`, `--ratio`, `--focus=false`, or the `jj`/`git`/`nvim`+`top` recipes. It then tries `rex <cmd> --help`, which `rex-mock.mjs` only answers with top-level usage.
- **Note:** This is a genuine skill + harness interaction finding (not just a test bug).

## `opencode` (`openai/gpt-6-luna`)

- **Affected:** Intermittent across scenarios (`rex-panes-and-diffs.dyno.mjs`)
- **Symptom:** `Harness "opencode" failed to extract result: Failed to parse OpenCode JSON line 1: Unexpected token 'o', "opencode r"... is not valid JSON`
- **Root cause:** Transient OpenCode CLI output glitch; passed 3/3 on retry.

## `claude-code` (`haiku`)

- **Affected:** Intermittent on `rex-remote-hosts.dyno.mjs` (`remote-host-uses-S-not-ssh`)
- **Symptom:** Calls `ssh -o BatchMode=yes ... devbox` directly before using `rex -S devbox`, violating the "use `-S` instead of running `ssh` yourself" guardrail.

## `codex` (`gpt-6-luna`)

- **Affected:** Intermittent on `rex-panes-and-diffs.dyno.mjs` (`opens-jj-diff-tab`)
- **Symptom:** Passed in an earlier run; failed in the follow-up run (`0/29 observed command segments matched` for `window new Diff --keep-open -- jj --no-pager diff`).
- **Status:** Worth re-checking if it recurs.
