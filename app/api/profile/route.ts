import { NextRequest, NextResponse } from "next/server";
import { resolveServerUser } from "@/lib/server-auth";
import { getServiceClient } from "@/lib/supabase-admin";
import type { Profile } from "@/types";

export const runtime = "nodejs";

/**
 * PATCH /api/profile
 * Server-only profile update for the authenticated user.
 * The uid is derived from the verified session — a uid in the request body is
 * ignored — so a user can only ever modify their own profile row.
 * Body: partial profile fields (camelCase).
 */
export async function PATCH(req: NextRequest) {
  const client = getServiceClient();
  if (!client) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 501 });
  }

  const identity = await resolveServerUser(req);
  if (!identity) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const uid = identity.id;

  const body = (await req.json()) as Record<string, unknown>;
  const existing = await client.from("profiles").select("*").eq("uid", uid).maybeSingle();
  const prev = (existing.data as Record<string, unknown> | null) ?? {};

  const pick = (key: string) =>
    body[key] === undefined ? prev[key] : body[key];

  const payload: Record<string, unknown> = {
    uid,
    username: pick("username") ?? "",
    display_name: pick("displayName") ?? "",
    email: pick("email") ?? "",
    avatar: pick("avatar") ?? null,
    phone: pick("phone") ?? "",
    bio: pick("bio") ?? "",
    hubs: pick("hubs") ?? [],
  };
  if (body.score !== undefined) payload.score = body.score;

  const { data, error } = await client
    .from("profiles")
    .upsert(payload)
    .eq("uid", uid)
    .select("*")
    .single();
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const r = data as Record<string, unknown>;
  const profile: Profile = {
    uid: String(r.uid),
    username: String(r.username ?? ""),
    displayName: String(r.display_name ?? r.username ?? ""),
    email: String(r.email ?? ""),
    avatar: r.avatar ? String(r.avatar) : null,
    phone: String(r.phone ?? ""),
    bio: String(r.bio ?? ""),
    score: Number(r.score ?? 0),
    hubs: (r.hubs as Profile["hubs"]) ?? [],
    followers: (r.followers as string[] | undefined) ?? [],
    following: (r.following as string[] | undefined) ?? [],
    followerCount: Number(r.follower_count ?? 0),
    followingCount: Number(r.following_count ?? 0),
    createdAt: String(r.created_at ?? new Date().toISOString()),
  };
  return NextResponse.json(profile);
}
