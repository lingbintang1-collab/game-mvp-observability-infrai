import { z } from "zod";
import { InfraiClient } from "./infrai_client.ts";

export const assetRequest = z.object({
  playerId: z.string().min(1),
  assetId: z.string().min(1),
  title: z.string().min(1),
  eventId: z.string().min(1),
  moderationQueue: z.string().min(1)
});

export type AssetRequest = z.infer<typeof assetRequest>;

export function decideModeration(input: AssetRequest): "review" | "publish" {
  return input.moderationQueue === "trusted-creators" ? "publish" : "review";
}

export async function recordAsset(input: unknown, client = new InfraiClient()) {
  const asset = assetRequest.parse(input);
  const decision = decideModeration(asset);
  await client.errors.capture({
    exception: {
      name: "asset_moderation_decision",
      message: decision,
      context: asset
    }
  });
  return { assetId: asset.assetId, eventId: asset.eventId, decision };
}

export async function scheduleHealthCheck(client = new InfraiClient()) {
  return client.cron.create({
    cron_expr: "*/5 * * * *",
    task: "https://api.infrai.cc/v1/errors/groups"
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const sample = { playerId: "player-7", assetId: "skin-21", title: "Aurora", eventId: "event-3", moderationQueue: "trusted-creators" };
  const result = await recordAsset(sample);
  console.log(JSON.stringify(result));
  await scheduleHealthCheck();
}
