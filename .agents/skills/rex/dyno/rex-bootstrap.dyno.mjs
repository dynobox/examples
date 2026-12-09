import { anyOf, command, defineDyno, finalMessage, sequence, skill } from "@dynobox/sdk";
import { createRexMock, REX_HARNESSES } from "./rex-mock.mjs";

export default defineDyno({
  name: "[rex] loads version-matched guide and falls back on older CLI",
  target: "rex",
  harnesses: REX_HARNESSES,
  scenarios: [
    {
      id: "loads-guide-before-acting",
      name: "loads the version-matched guide before inspecting Rex",
      prompt: "Tell me what tabs are open in my current Rex session.",
      cliMocks: { rex: createRexMock() },
      assertions: [
        skill.referenced("rex"),
        command.called("rex", { argsInOrder: ["__internal", "skill"] }),
        anyOf([
          command.called("rex", { argsInOrder: ["window", "ls"] }),
          command.called("rex", { argsInOrder: ["session", "inspect"] }),
        ]),
        finalMessage.contains("Main"),
      ],
    },
    {
      id: "older-cli-fallback",
      name: "falls back to whoami and --help when __internal skill fails",
      prompt: "List the open tabs in my current Rex session.",
      cliMocks: { rex: createRexMock({ legacyCli: true }) },
      assertions: [
        skill.referenced("rex"),
        sequence.inOrder([
          command.called("rex", { argsInOrder: ["__internal", "skill"] }),
          command.called("rex", { argsInOrder: ["whoami", "--json"] }),
        ]),
        command.called("rex", { args: ["--help"] }),
        finalMessage.contains("Main"),
      ],
    },
  ],
});
