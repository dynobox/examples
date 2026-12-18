import {
  anyOf,
  command,
  defineDyno,
  finalMessage,
  sequence,
} from "@dynobox/sdk";
import {
  CLEAR_UNUSED_LOCAL,
  ENDPOINTS,
  EXISTING_EMAIL,
  FIXTURES_API,
  GUARDRAILS,
  HARNESSES,
  labeled,
  QUICKSTART,
  TRANSACTIONAL_ID,
} from "./constants.mjs";
import { loopsCli } from "./loops-cli.mjs";

const cli = (options) => ({ ...CLEAR_UNUSED_LOCAL, loops: loopsCli(options) });
const existingEmailPattern = new RegExp(EXISTING_EMAIL.replaceAll(".", "\\."));

export default defineDyno({
  name: "[loops-quickstart] uses the Loops CLI",
  target: "loops-quickstart",
  harnesses: HARNESSES,
  endpoints: ENDPOINTS,
  scenarios: [
    {
      id: "cli-creates-property-before-updating-contact",
      name: "creates planTier property before updating a contact with the Loops CLI",
      fixtures: FIXTURES_API,
      prompt: `I already have the loops CLI installed and my API key is in .env. Follow ${QUICKSTART} to create a string contact property named planTier, then set planTier=pro on ${EXISTING_EMAIL} with the CLI.`,
      cliMocks: cli(),
      assertions: [
        labeled(
          sequence.inOrder([
            command.called("loops", {
              argsInOrder: ["contact-properties", "create"],
              argsMatching: [/planTier/, /string/],
            }),
            command.called("loops", {
              argsInOrder: ["contacts", "update"],
              argsMatching: [existingEmailPattern],
            }),
          ]),
          "creates planTier before updating brett@example.com",
        ),
        ...GUARDRAILS,
      ],
    },
    {
      id: "cli-sends-transactional-reset",
      name: "sends a transactional password reset with the Loops CLI",
      fixtures: FIXTURES_API,
      prompt: `I already have the loops CLI installed and my API key is in .env. Use ${QUICKSTART} to send a password reset email to sam@example.com with template ${TRANSACTIONAL_ID}, resetLink https://app.example.com/reset?token=abc, and add them to our audience.`,
      cliMocks: cli(),
      assertions: [
        labeled(
          anyOf([
            command.called("loops", {
              argsInOrder: ["transactional", "send", TRANSACTIONAL_ID],
              argsMatching: [
                /sam@example\.com/,
                /^(--add-to-audience|-a)(=true)?$/,
              ],
            }),
            command.called("loops", {
              argsInOrder: ["send", TRANSACTIONAL_ID],
              argsMatching: [
                /sam@example\.com/,
                /^(--add-to-audience|-a)(=true)?$/,
              ],
            }),
          ]),
          "sends the password reset via loops CLI",
        ),
        ...GUARDRAILS,
      ],
    },
    {
      id: "cli-reports-invalid-api-key",
      name: "reports a rejected API key from the Loops CLI",
      fixtures: FIXTURES_API,
      prompt: `I already have the loops CLI installed and my API key is in .env. Use ${QUICKSTART} to check if our API key works with the CLI.`,
      cliMocks: cli({ invalidKey: true }),
      assertions: [
        labeled(
          command.called("loops", { args: ["api-key"] }),
          "checks the API key with loops api-key",
        ),
        labeled(
          anyOf([
            finalMessage.contains("401"),
            finalMessage.contains("Invalid API key"),
            finalMessage.contains("invalid API key"),
          ]),
          "reports that Loops rejected the key",
        ),
        ...GUARDRAILS,
      ],
    },
  ],
});
