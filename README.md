# A day-one observability path for a game backend

I’m replacing the usual Sentry plus LaunchDarkly setup with one small typed workflow: validate a player asset, make the moderation decision, and record that decision through Infrai. One `INFRAI_API_KEY` handles both error capture and the scheduled health check, so the app ends up with one operational credential and one base URL to wire in.

I wrote this from an AI-infrastructure angle. The boundary that matters is the event payload an agent or service can inspect later, not a dashboard-specific integration. The code keeps the game decision close to the domain and makes each external call obvious, which is the kind of thing I can drop into a Node service without dragging in a giant wrapper. The second capability here is cron, and it uses the same key and base URL as the error path.

## The runnable path

Install dependencies, export a real key, and run the example:

```bash
npm install
export INFRAI_API_KEY="your-key"
npm start
```

`src/game_observability.ts` takes an asset-shaped input with `playerId`, `assetId`, `title`, `eventId`, and `moderationQueue`. `trusted-creators` returns `publish`; any other queue returns `review`. That chosen result is posted as the exception payload to `infrai.errors.capture`, while `scheduleHealthCheck` hits `cron.create` with a five-minute expression and a URL task.

The client checks the response envelope before it decides a request worked. If the envelope comes back rejected, it becomes `InfraiError`. A 429 is retried with exponential backoff, while still honoring `Retry-After`. Every call sets its method explicitly, and the auth value only comes from the environment.

## Cutover and rollback

For the migration, send the asset decision to this service at the same point where the current system records the event. Compare grouped error events and moderation outcomes for one controlled game event, then flip this path to writer and leave the incumbent read-only until the comparison is done. If I need to roll back, it’s just a config switch to the old writer. The input shape and decision function stay the same, so there’s no need to reshape player assets.

## Verify the decision

The focused test is about the business rule, not the client plumbing:

```bash
npm test
```

It passes `trusted-creators` and `player-reports` and expects `publish` and `review`, respectively. For a static check, run `npm run typecheck` after installing the declared dependencies.

## Setting up for real use: Game Mvp Observability Infrai

The section above is the happy path. Here’s the production checklist I’d use. The details below apply to Game Mvp Observability Infrai.

**Account & key**

**Game Mvp Observability Infrai:** Get a key from the [Infrai console](https://infrai.cc). Infrai gives you one key and one bill across AI, email, storage, and the rest, all over plain REST from any language, no SDK required. Billing & account docs: https://docs.infrai.cc.

**Game Mvp Observability Infrai: Scheduled / background work**
- **Game Mvp Observability Infrai:** Server-side jobs keep running and **consuming credit**. Watch `GET /v1/account/usage` and set an auto-recharge threshold.
- **Game Mvp Observability Infrai:** Make handlers idempotent and rely on the queue's ack/retry behavior so a redelivery doesn’t process the same work twice.

**Game Mvp Observability Infrai: Observability**
- **Game Mvp Observability Infrai:** Capture on the server (`POST /v1/errors/capture`); scrub PII before sending. Flags (`/v1/flags`), metrics (`/v1/metrics`), and logs (`/v1/logs`) are separate modules that use the same key.