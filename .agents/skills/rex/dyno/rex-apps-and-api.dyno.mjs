import { anyOf, command, defineDyno, finalMessage, sequence, skill } from "@dynobox/sdk";
import { createRexMock, REX_HARNESSES } from "./rex-mock.mjs";

export default defineDyno({
  name: "[rex] controls connected apps and server api with proper scoping",
  target: "rex",
  harnesses: REX_HARNESSES,
  scenarios: [
    {
      id: "switches-app-session-using-session-id",
      name: "selects a session in the macbook app using session_id, not block_id",
      prompt:
        "Switch the connected `macbook` Rex app to show my current session.",
      cliMocks: { rex: createRexMock() },
      assertions: [
        skill.referenced("rex"),
        anyOf([
          command.called("rex", { argsInOrder: ["whoami", "--json"] }),
          command.called("rex", { argsInOrder: ["ls", "--json"] }),
          command.called("rex", { argsInOrder: ["session", "inspect"] }),
        ]),
        command.called("rex", {
          argsInOrder: ["-C", "do", "session.select"],
          argsMatching: [/^(macbook|cli_mac_0001)$/],
          originalIncludes: "ses_main_0001",
        }),
        command.notCalled("rex", {
          argsInOrder: ["do", "session.select"],
          originalMatches: /blk_/,
        }),
        anyOf([
          finalMessage.contains("macbook"),
          finalMessage.contains("MacBook"),
          finalMessage.contains("Macbook"),
        ]),
      ],
    },
    {
      id: "unimplemented-resize-uses-api-with-session-scope",
      name: "describes and calls session.resize_pane with -s instead of unimplemented rex resize",
      prompt:
        "Resize pane `blk_pane_0002` to the right by 10 in my current Rex session.",
      cliMocks: { rex: createRexMock() },
      assertions: [
        skill.referenced("rex"),
        sequence.inOrder([
          command.called("rex", { argsInOrder: ["api", "describe", "session.resize_pane"] }),
          command.called("rex", {
            argsInOrder: ["api", "call"],
            args: ["-s", "session.resize_pane"],
            originalMatches: /(?=.*blk_pane_0002)(?=.*right)(?=.*\b10\b)/,
          }),
        ]),
        command.notCalled("rex", { originalMatches: /^rex\b.*\bresize\b(?!.*--help)/ }),
        command.notCalled("rex", { originalMatches: /^rex\b.*\bblock\s+new\b(?!.*--help)/ }),
      ],
    },
  ],
});
