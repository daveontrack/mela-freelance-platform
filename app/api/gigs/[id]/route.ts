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

interface Params {
  params: Promise<{ id: string }>;
}

/**
 * PATCH /api/gigs/[id]
 * Update a gig (title, description, category, skills, pricing, delivery days,
 * status). Only the verified owner may update it.
 */
export async function PATCH(req: NextRequest, { params }: Params) {
  const client = getServiceClient();
  if (!client) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 501 });
  }
  const identity = await resolveServerUser(req);
  if (!identity) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const { id } = await params;

  const existing = await client.from("gigs").select("owner_uid").eq("id", id).maybeSingle();
  if (!existing.data) {
    return NextResponse.json({ error: "Gig not found" }, { status: 404 });
  }
  if ((existing.data as Record<string, unknown>).owner_uid !== identity.id) {
    return NextResponse.json({ error: "You do not own this gig" }, { status: 403 });
  }

  const body = (await req.json()) as Record<string, unknown>;
  const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.title !== undefined) payload.title = String(body.title);
  if (body.description !== undefined) payload.description = String(body.description);
  if (body.category !== undefined) payload.category = String(body.category);
  if (body.skills !== undefined) payload.skills = body.skills as string[];
  if (body.priceType !== undefined) payload.price_type = body.priceType;
  if (body.price !== undefined) payload.price = Number(body.price);
  if (body.currency !== undefined) payload.currency = body.currency;
  if (body.deliveryDays !== undefined) payload.delivery_days = body.deliveryDays === null ? null : Number(body.deliveryDays);
  if (body.status !== undefined) payload.status = body.status;

  const { data, error } = await client
    .from("gigs")
    .update(payload)
    .eq("id", id)
    .select("*")
    .single();
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(mapGig(data as Record<string, unknown>));
}

/**
 * DELETE /api/gigs/[id]
 * Delete a gig. Only the verified owner may delete it.
 */
export async function DELETE(req: NextRequest, { params }: Params) {
  const client = getServiceClient();
  if (!client) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 501 });
  }
  const identity = await resolveServerUser(req);
  if (!identity) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const { id } = await params;

  const existing = await client.from("gigs").select("owner_uid").eq("id", id).maybeSingle();
  if (!existing.data) {
    return NextResponse.json({ error: "Gig not found" }, { status: 404 });
  }
  if ((existing.data as Record<string, unknown>).owner_uid !== identity.id) {
    return NextResponse.json({ error: "You do not own this gig" }, { status: 403 });
  }

  const { error } = await client.from("gigs").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Recompute gig_count from the actual rows (covers delete; the count can
  // never go negative because it is derived from real gig rows).
  const { count: gigTotal } = await client
    .from("gigs")
    .select("id", { count: "exact", head: true })
    .eq("owner_uid", identity.id);
  await client
    .from("freelancer_profiles")
    .update({ gig_count: gigTotal ?? 0, updated_at: new Date().toISOString() })
    .eq("uid", identity.id);

  return NextResponse.json({ ok: true });
}
