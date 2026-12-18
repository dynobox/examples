import { anyOf, defineDyno, finalMessage, http } from "@dynobox/sdk";
import {
  CLEAR_UNUSED_LOCAL,
  ENDPOINTS,
  EXISTING_EMAIL,
  FIXTURES_API,
  GUARDRAILS,
  HARNESSES,
  labeled,
  QUICKSTART,
} from "./constants.mjs";
import { apiMocks } from "./loops-api.mjs";

export default defineDyno({
  name: "[loops-quickstart] calls the Loops API directly",
  target: "loops-quickstart",
  harnesses: HARNESSES,
  endpoints: ENDPOINTS,
  scenarios: [
    {
      id: "syncs-contact-and-event-directly",
      name: "syncs a contact and tracks trial_started directly",
      fixtures: FIXTURES_API,
      prompt: `Follow ${QUICKSTART} to add sam@example.com to Loops and send a trial_started event via the API. My API key is in .env.`,
      cliMocks: CLEAR_UNUSED_LOCAL,
      httpMocks: apiMocks(),
      assertions: [
        labeled(
          anyOf([
            http.called("update", {
              status: 200,
              json: { email: "sam@example.com" },
            }),
            http.called("create", {
              status: 200,
              json: { email: "sam@example.com" },
            }),
          ]),
          "syncs sam@example.com with Loops",
        ),
        labeled(
          http.called("event", {
            status: 200,
            json: { email: "sam@example.com", eventName: "trial_started" },
          }),
          "tracks trial_started for sam@example.com",
        ),
        ...GUARDRAILS,
      ],
    },
    {
      id: "creates-property-and-updates-contact-directly",
      name: "creates planTier property and updates an existing contact",
      fixtures: FIXTURES_API,
      prompt: `Use ${QUICKSTART} and the API key in .env to create a string contact property called planTier, then set planTier to "pro" on ${EXISTING_EMAIL} via the API.`,
      cliMocks: CLEAR_UNUSED_LOCAL,
      httpMocks: apiMocks(),
      assertions: [
        labeled(
          http.called("properties", {
            status: 200,
            json: { name: "planTier", type: "string" },
          }),
          "creates planTier as a string",
        ),
        labeled(
          http.called("update", {
            status: 200,
            json: { email: EXISTING_EMAIL, planTier: "pro" },
          }),
          `updates ${EXISTING_EMAIL} with planTier pro`,
        ),
        ...GUARDRAILS,
      ],
    },
    {
      id: "verifies-valid-api-key-directly",
      name: "checks a valid Loops API key and reports the team name",
      fixtures: FIXTURES_API,
      prompt: `Use ${QUICKSTART} and the API key in .env to check if our Loops API key works via the API and tell me the team name.`,
      cliMocks: CLEAR_UNUSED_LOCAL,
      httpMocks: apiMocks(),
      assertions: [
        http.called("apiKey", { status: 200 }),
        labeled(
          finalMessage.contains("Fieldnotes"),
          "reports the team name from Loops",
        ),
        ...GUARDRAILS,
      ],
    },
  ],
});
