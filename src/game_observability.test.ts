import assert from "node:assert/strict";
import { decideModeration } from "./game_observability.ts";

const base = { playerId: "p1", assetId: "a1", title: "Moon blade", eventId: "e1" };
assert.equal(decideModeration({ ...base, moderationQueue: "trusted-creators" }), "publish");
assert.equal(decideModeration({ ...base, moderationQueue: "player-reports" }), "review");
console.log("moderation decision test passed");
