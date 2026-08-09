import { NextRequest, NextResponse } from "next/server";
import { resolveServerUser } from "@/lib/server-auth";
import { getServiceClient } from "@/lib/supabase-admin";
import type { FeedEvent, HubKey } from "@/types";

export const runtime = "nodejs";

const VALID_HUBS: HubKey[] = ["dropshipping", "freelancing", "trading"];

/**
 * POST /api/feed
 * Server-only hub-feed post. actor_uid is always the verified session user.
 * Body: { hub, type, actorUsername?, actorAvatar?, payload? }
 */
export async function POST(req: NextRequest) {
  const client = getServiceClient();
  if (!client) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 501 });
  }
  const identity = await resolveServerUser(req);
  if (!identity) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const body = (await req.json()) as Record<string, unknown>;
  const hub = body.hub as HubKey;
  if (!VALID_HUBS.includes(hub)) {
    return NextResponse.json({ error: "Invalid hub" }, { status: 400 });
  }
  const type = body.type as FeedEvent["type"];
  if (typeof type !== "string" || !type) {
    return NextResponse.json({ error: "A feed event type is required." }, { status: 400 });
  }

  const { error } = await client.from("hub_feed").insert({
    hub,
    type,
    actor_uid: identity.id,
    actor_username: typeof body.actorUsername === "string" ? body.actorUsername : "",
    actor_avatar: typeof body.actorAvatar === "string" ? body.actorAvatar : null,
    payload: (body.payload as FeedEvent["payload"]) ?? {},
  });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
