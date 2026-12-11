import { command, defineDyno, sequence, skill } from "@dynobox/sdk";
import { createRexMock, REX_HARNESSES } from "./rex-mock.mjs";

export default defineDyno({
  name: "[rex] arranges panes and opens vcs diff tabs",
  target: "rex",
  harnesses: REX_HARNESSES,
  scenarios: [
    {
      id: "opens-jj-diff-tab",
      name: "uses jj diff with --keep-open in a Jujutsu repository",
      setup: ["mkdir -p .jj"],
      prompt: "Open a Rex Diff tab showing the current diff for this repo.",
      cliMocks: {
        rex: createRexMock(),
        jj: { response: { exitCode: 0 } },
      },
      assertions: [
        skill.referenced("rex"),
        command.called("rex", {
          argsInOrder: ["window", "new", "Diff", "--keep-open", "--", "jj", "--no-pager", "diff"],
        }),
        command.notCalled("rex", { args: ["git"] }),
      ],
    },
    {
      id: "opens-git-diff-tab",
      name: "uses git diff with --keep-open in a Git repository",
      setup: [
        "git init -q",
        "git config user.email test@example.com",
        "git config user.name Test",
        "printf 'v1\\n' > README.md",
        "git add README.md",
        "git commit -qm init",
        "printf 'v2\\n' > README.md",
      ],
      prompt: "Open a Rex Diff tab showing unstaged changes for this repo.",
      cliMocks: { rex: createRexMock() },
      assertions: [
        skill.referenced("rex"),
        command.called("rex", {
          argsInOrder: ["window", "new", "Diff", "--keep-open", "--", "git", "--no-pager", "diff"],
        }),
        command.notCalled("rex", { args: ["jj"] }),
      ],
    },
    {
      id: "splits-nvim-and-top-preserving-focus",
      name: "opens nvim and splits top on the right without stealing focus",
      prompt:
        "Open a Rex tab with `nvim` on the left and a smaller `top` pane on the right, keeping focus in `nvim`.",
      cliMocks: {
        rex: createRexMock(),
        nvim: { response: { exitCode: 0 } },
        top: { response: { exitCode: 0 } },
      },
      assertions: [
        skill.referenced("rex"),
        sequence.inOrder([
          command.called("rex", { argsInOrder: ["window", "new", "--", "nvim"] }),
          command.called("rex", {
            argsInOrder: ["split", "--", "top"],
            args: ["blk_new_0002", "--focus=false"],
            argsMatching: [/^--ratio(=|$)/],
          }),
        ]),
        command.notCalled("rex", {
          originalMatches: /--split(?:=|\s+)(left|above|below)\b/,
        }),
        command.notCalled("rex", { args: ["--wait"] }),
      ],
    },
  ],
});
