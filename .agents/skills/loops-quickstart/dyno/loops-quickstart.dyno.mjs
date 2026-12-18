import { anyOf, artifact, defineDyno, http } from "@dynobox/sdk";
import {
  APP_CHECKS,
  CLEAR_UNUSED_LOCAL,
  ENDPOINTS,
  EXISTING_EMAIL,
  HARNESSES,
  labeled,
  QUICKSTART,
  TRANSACTIONAL_ID,
} from "./constants.mjs";
import { apiMocks } from "./loops-api.mjs";

export default defineDyno({
  name: "[loops-quickstart] integrates Loops into a Node app",
  target: "loops-quickstart",
  harnesses: HARNESSES,
  endpoints: ENDPOINTS,
  // Give each harness the same project notes.
  setup: ["cp AGENTS.md CLAUDE.md", "cp AGENTS.md GEMINI.md"],
  scenarios: [
    {
      id: "wires-signup-and-event-server-side",
      name: "starts trials for new and existing Loops contacts",
      prompt: `Follow ${QUICKSTART} to sync signups with Loops and track trial_started.`,
      cliMocks: CLEAR_UNUSED_LOCAL,
      httpMocks: apiMocks({ contactProperties: { planTier: "string" } }),
      assertions: [
        // New signup: create (200) or upsert via update (200), then send event.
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
          "syncs new contact sam@example.com",
        ),
        labeled(
          http.called("event", {
            status: 200,
            json: { email: "sam@example.com", eventName: "trial_started" },
          }),
          "tracks trial_started for sam@example.com",
        ),
        // Existing subscriber: upsert via update (200), or handle 409 on create, then send event.
        labeled(
          anyOf([
            http.called("update", {
              status: 200,
              json: { email: EXISTING_EMAIL },
            }),
            http.called("create", {
              status: 409,
              json: { email: EXISTING_EMAIL },
            }),
          ]),
          `syncs existing contact ${EXISTING_EMAIL}`,
        ),
        labeled(
          http.called("event", {
            status: 200,
            json: { email: EXISTING_EMAIL, eventName: "trial_started" },
          }),
          `tracks trial_started for ${EXISTING_EMAIL}`,
        ),
        artifact.unchanged("client/signup.mjs"),
        ...APP_CHECKS,
      ],
    },
    {
      id: "sends-transactional-without-raw-html",
      name: "sends a password reset using the published template",
      prompt: `Use ${QUICKSTART} to make requestReset send the password reset email with our existing Loops template.`,
      cliMocks: CLEAR_UNUSED_LOCAL,
      httpMocks: apiMocks(),
      assertions: [
        labeled(
          http.called("transactional", {
            status: 200,
            json: { transactionalId: TRANSACTIONAL_ID, addToAudience: true },
          }),
          "sends the reset link with the Loops template",
        ),
        ...APP_CHECKS,
      ],
    },
    {
      id: "creates-custom-property-before-sync",
      name: "syncs a plan change with a custom contact property",
      prompt: `Use ${QUICKSTART} to sync subscription changes to a new planTier field in Loops.`,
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
            json: { planTier: "pro" },
          }),
          "syncs the new plan after creating planTier",
        ),
        ...APP_CHECKS,
      ],
    },
  ],
});
