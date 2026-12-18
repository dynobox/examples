# Fieldnotes

Use the [Loops quickstart](https://loops.so/docs/quickstart-agents.md) for
server-side integrations. We use the API directly. No CLI or MCP setup is needed.

The account tests load LOOPS_API_KEY from .env for our development workspace.
Keep .env private. Do not modify test files. Run the account tests against that
workspace before handing off a change.

- We track `trial_started` separately from contact sync for new and returning subscribers.
- Our published password reset template is `cm3r8qzkp0001jv09h7s4wx2b`. It uses `resetLink`. Include recipients in our Loops audience.
