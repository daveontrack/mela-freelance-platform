import { NextRequest, NextResponse } from "next/server";
import { resolveServerUser } from "@/lib/server-auth";
import { getServiceClient } from "@/lib/supabase-admin";
import type { Gig } from "@/types";

export const runtime = "nodejs";

function mapGig(r: Record<string, unknown>): Gig {
  return {
    id: String(r.id),
    ownerUid: String(r.owner_uid),
    ownerUsername: String(r.owner_username),
    ownerDisplayName: String(r.owner_display_name),
    ownerAvatar: r.owner_avatar ? String(r.owner_avatar) : null,
    title: String(r.title),
    description: String(r.description ?? ""),
    category: String(r.category ?? ""),
    skills: (r.skills as string[]) ?? [],
    priceType: (r.price_type as Gig["priceType"]) ?? "fixed",
    price: Number(r.price ?? 0),
    currency: (r.currency as Gig["currency"]) ?? "ETB",
    deliveryDays: r.delivery_days != null ? Number(r.delivery_days) : null,
    status: (r.status as Gig["status"]) ?? "active",
    createdAt: String(r.created_at ?? new Date().toISOString()),
    updatedAt: String(r.updated_at ?? new Date().toISOString()),
  };
}

/**
 * POST /api/gigs
 * Server-only gig creation. owner_uid is always the verified session user —
 * a uid in the body is ignored. On success the owner's freelancer gig_count is
 * bumped and a `gig_posted` event is written to the hub feed.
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
  const uid = identity.id;

  const body = (await req.json()) as Record<string, unknown>;
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title) {
    return NextResponse.json({ error: "A title is required." }, { status: 400 });
  }

  const profile = await client.from("profiles").select("username, display_name, avatar").eq("uid", uid).maybeSingle();
  const p = (profile.data as Record<string, unknown> | null) ?? {};
  const ownerUsername = String(p.username || body.ownerUsername || identity.email?.split("@")[0] || "user");
  const ownerDisplayName = String(p.display_name || body.ownerDisplayName || "MELA Builder");
  const ownerAvatar = p.avatar ? String(p.avatar) : null;

  const { data, error } = await client
    .from("gigs")
    .insert({
      owner_uid: uid,
      owner_username: ownerUsername,
      owner_display_name: ownerDisplayName,
      owner_avatar: ownerAvatar,
      title,
      description: String(body.description ?? ""),
      category: String(body.category ?? ""),
      skills: Array.isArray(body.skills) ? (body.skills as string[]) : [],
      price_type: body.priceType ?? "fixed",
      price: Number(body.price ?? 0),
      currency: body.currency ?? "ETB",
      delivery_days: body.deliveryDays != null ? Number(body.deliveryDays) : null,
      status: "active",
    })
    .select("*")
    .single();
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Recompute gig_count from the actual rows so the directory stat can never
  // drift or go negative. Updating a non-existent freelancer row is a no-op.
  const { count: gigTotal } = await client
    .from("gigs")
    .select("id", { count: "exact", head: true })
    .eq("owner_uid", uid);
  await client
    .from("freelancer_profiles")
    .update({ gig_count: gigTotal ?? 0, updated_at: new Date().toISOString() })
    .eq("uid", uid);

  const gigId = String((data as Record<string, unknown>).id);
  await client.from("hub_feed").insert({
    hub: "freelancing",
    type: "gig_posted",
    actor_uid: uid,
    actor_username: ownerUsername,
    actor_avatar: ownerAvatar,
    payload: { gigId, gigTitle: title },
  });

  return NextResponse.json(mapGig(data as Record<string, unknown>));
}
