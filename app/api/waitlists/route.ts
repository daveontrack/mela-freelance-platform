import { NextRequest, NextResponse } from "next/server";
import { resolveServerUser } from "@/lib/server-auth";
import { getServiceClient } from "@/lib/supabase-admin";
import type { HubKey } from "@/types";

export const runtime = "nodejs";

const VALID_HUBS: HubKey[] = ["dropshipping", "freelancing", "trading"];

/**
 * POST /api/waitlists  { hub }
 * Join a hub: records the waitlist row and adds the hub to the verified
 * session user's profiles.hubs array.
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

  await client.from("waitlists").upsert(
    { user_id: identity.id, hub, status: "joined" },
    { onConflict: "user_id,hub" }
  );

  const profile = await client.from("profiles").select("hubs").eq("uid", identity.id).maybeSingle();
  const hubs = (((profile.data as Record<string, unknown> | null)?.hubs as HubKey[] | null) ?? []);
  if (!hubs.includes(hub)) {
    await client.from("profiles").update({ hubs: [...hubs, hub] }).eq("uid", identity.id);
  }

  return NextResponse.json({ ok: true });
}

/**
 * DELETE /api/waitlists  { hub }
 * Leave a hub: marks the waitlist row as left and removes the hub from the
 * verified session user's profiles.hubs array.
 */
export async function DELETE(req: NextRequest) {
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

  await client
    .from("waitlists")
    .update({ status: "left" })
    .eq("user_id", identity.id)
    .eq("hub", hub);

  const profile = await client.from("profiles").select("hubs").eq("uid", identity.id).maybeSingle();
  const hubs = (((profile.data as Record<string, unknown> | null)?.hubs as HubKey[] | null) ?? []);
  await client.from("profiles").update({ hubs: hubs.filter((h) => h !== hub) }).eq("uid", identity.id);

  return NextResponse.json({ ok: true });
}
