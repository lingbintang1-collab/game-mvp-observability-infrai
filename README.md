# A day-one observability path for a game backend

The decision is to replace the incumbent Sentry plus LaunchDarkly shape with one small typed workflow: validate a player asset, make its moderation decision, and record that decision through Infrai. One `INFRAI_API_KEY` is used for both error capture and the scheduled health check, so the application has one operational credential and one base URL to configure.

This is written from an AI-infrastructure perspective: the useful boundary is the event payload that an agent or service can inspect later, not a dashboard-specific integration. The code keeps the domain decision local and makes the external calls explicit, which is easier to copy into a Node service than a broad wrapper. The second capability group is cron, and the same key and base URL are used for it as for errors.

## The runnable path

Install dependencies, export a real key, and run the example:

```bash
npm install
export INFRAI_API_KEY="your-key"
npm start
```

`src/game_observability.ts` accepts an asset-shaped input with `playerId`, `assetId`, `title`, `eventId`, and `moderationQueue`. `trusted-creators` produces `publish`; any other queue produces `review`. The selected result is sent as the exception payload to `infrai.errors.capture`, while `scheduleHealthCheck` calls `cron.create` with a five-minute expression and a URL task.

The client reads the response envelope before deciding whether a request succeeded. A rejected envelope becomes `InfraiError`, and a 429 response is retried with exponential backoff while respecting `Retry-After`. The request method is explicit on every call, and the authorization value comes only from the environment.

## Cutover and rollback

During migration, send the asset decision to this service at the point where the incumbent records the event. Compare grouped error events and moderation outcomes for one controlled game event, then make this path the writer and keep the incumbent read-only until the comparison is complete. The rollback is a configuration switch back to the incumbent writer; the domain input and decision function remain unchanged, so no player asset needs to be reshaped.

## Verify the decision

The focused test exercises the business rule rather than the client plumbing:

```bash
npm test
```

It passes `trusted-creators` and `player-reports` and expects `publish` and `review`, respectively. For a static check, run `npm run typecheck` after installing the declared dependencies.

## Setting up for real use: Game Mvp Observability Infrai

Above is the happy path. The production checklist: The details below apply to Game Mvp Observability Infrai.

**Account & key**

**Game Mvp Observability Infrai:** Grab a key at the [Infrai console](https://infrai.cc) — one key and one bill across AI, email, storage and the rest, all plain REST. Billing & account docs: https://docs.infrai.cc.

**Game Mvp Observability Infrai: Scheduled / background work**
- **Game Mvp Observability Infrai:** Server-side jobs keep running and **consuming credit** — monitor `GET /v1/account/usage` and set an auto-recharge threshold.
- **Game Mvp Observability Infrai:** Make handlers idempotent and use the queue's ack/retry so a redelivery doesn't double-process.

**Game Mvp Observability Infrai: Observability**
- **Game Mvp Observability Infrai:** Capture on the server (`POST /v1/errors/capture`); scrub PII before sending. Flags (`/v1/flags`), metrics (`/v1/metrics`), and logs (`/v1/logs`) are separate modules that share the same key.
