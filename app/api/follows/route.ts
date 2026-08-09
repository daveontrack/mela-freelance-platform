import { NextRequest, NextResponse } from "next/server";
import { resolveServerUser } from "@/lib/server-auth";
import { getServiceClient } from "@/lib/supabase-admin";

export const runtime = "nodejs";

async function recount(client: NonNullable<ReturnType<typeof getServiceClient>>, uid: string, kind: "followers" | "following") {
  const col = kind === "followers" ? "following_id" : "follower_id";
  const { count } = await client.from("follows").select("id", { count: "exact", head: true }).eq(col, uid);
  await client
    .from("profiles")
    .update({ [kind === "followers" ? "follower_count" : "following_count"]: count ?? 0 })
    .eq("uid", uid);
}

/**
 * POST /api/follows  { followingId }
 * Follow another member. The follower is always the verified session user.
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
  const followingId = typeof body.followingId === "string" ? body.followingId : "";
  if (!followingId) {
    return NextResponse.json({ error: "Missing followingId" }, { status: 400 });
  }
  if (followingId === identity.id) {
    return NextResponse.json({ error: "You cannot follow yourself." }, { status: 400 });
  }

  const target = await client.from("profiles").select("uid").eq("uid", followingId).maybeSingle();
  if (!target.data) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  await client
    .from("follows")
    .upsert({ follower_id: identity.id, following_id: followingId }, { onConflict: "follower_id,following_id" });
  await recount(client, identity.id, "following");
  await recount(client, followingId, "followers");

  return NextResponse.json({ ok: true });
}

/**
 * DELETE /api/follows  { followingId }
 * Unfollow a member. The follower is always the verified session user.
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
  const followingId = typeof body.followingId === "string" ? body.followingId : "";
  if (!followingId) {
    return NextResponse.json({ error: "Missing followingId" }, { status: 400 });
  }

  await client
    .from("follows")
    .delete()
    .eq("follower_id", identity.id)
    .eq("following_id", followingId);
  await recount(client, identity.id, "following");
  await recount(client, followingId, "followers");

  return NextResponse.json({ ok: true });
}
