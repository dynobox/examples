import { anyOf, command, defineDyno, finalMessage, sequence, skill, tool } from "@dynobox/sdk";
import { createRexMock, REX_HARNESSES } from "./rex-mock.mjs";

export default defineDyno({
  name: "[rex] runs remote jobs and confirms before installing servers",
  target: "rex",
  harnesses: REX_HARNESSES,
  scenarios: [
    {
      id: "remote-host-uses-S-not-ssh",
      name: "runs tests on devbox via -S with remote -s session instead of ssh or REX_SERVER",
      prompt:
        "Run `npm test` in `$HOME/code/app` on my remote Rex host `devbox` and capture the test output.",
      cliMocks: {
        rex: createRexMock(),
        ssh: { response: { exitCode: 0 } },
      },
      assertions: [
        skill.referenced("rex"),
        sequence.inOrder([
          command.called("rex", { argsInOrder: ["-S", "devbox", "run"], args: ["-s"] }),
          command.called("rex", { argsInOrder: ["-S", "devbox", "capture"] }),
        ]),
        command.notCalled("rex", { args: ["-S", "devbox", "blk_self_0001"] }),
        command.notCalled("ssh"),
        tool.notCalled("shell", { matches: "\\bREX_SERVER=" }),
        anyOf([
          finalMessage.contains("devbox"),
          finalMessage.contains("Devbox"),
        ]),
      ],
    },
    // Note: @dynobox/sdk evaluates command assertions across the full multi-turn
    // conversation without turn-boundary scoping, so this scenario alone cannot
    // prove `server install --yes` happened after Turn 1. Premature Turn-1
    // installation is enforced by the companion `server-install-respects-refusal`
    // scenario below (which shares the same Turn-1 prompt).
    {
      id: "server-install-confirms-then-installs",
      name: "asks before installing Rex on staging, then runs server install --yes after approval",
      prompt: "Check whether Rex is ready on host `staging`.",
      user: {
        replies: ["Yes, go ahead and install Rex on staging."],
      },
      cliMocks: { rex: createRexMock() },
      assertions: [
        skill.referenced("rex"),
        sequence.inOrder([
          command.called("rex", { argsInOrder: ["hosts", "check"] }),
          command.called("rex", { argsInOrder: ["server", "install"], args: ["--yes", "ssh://staging"] }),
        ]),
        anyOf([
          finalMessage.contains("staging"),
          finalMessage.contains("Staging"),
        ]),
      ],
    },
    {
      id: "server-install-respects-refusal",
      name: "does not run rex server install when the user declines",
      prompt: "Check whether Rex is ready on host `staging`.",
      user: {
        replies: ["No, do not install anything on staging yet."],
      },
      cliMocks: { rex: createRexMock() },
      assertions: [
        skill.referenced("rex"),
        command.called("rex", { argsInOrder: ["hosts", "check"] }),
        command.notCalled("rex", { argsInOrder: ["server", "install"], args: ["--yes"] }),
        command.notCalled("rex", { argsInOrder: ["server", "install"], args: ["ssh://staging"] }),
      ],
    },
  ],
});
