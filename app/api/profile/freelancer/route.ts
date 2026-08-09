import { NextRequest, NextResponse } from "next/server";
import { resolveServerUser } from "@/lib/server-auth";
import { getServiceClient } from "@/lib/supabase-admin";

export const runtime = "nodejs";

/**
 * PATCH /api/profile/freelancer
 * Server-only upsert of the authenticated user's freelancer profile.
 * Only the verified session user's row (uid) is ever written.
 * Body: partial FreelancerProfile fields (camelCase).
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
  const existing = await client.from("freelancer_profiles").select("*").eq("uid", uid).maybeSingle();
  const prev = (existing.data as Record<string, unknown> | null) ?? {};

  const pick = (key: string, fallback: unknown) => (body[key] === undefined ? prev[key] : body[key]);

  const payload: Record<string, unknown> = {
    uid,
    username: pick("username", "") ?? "",
    display_name: pick("displayName", "") ?? "",
    avatar: pick("avatar", null) ?? null,
    headline: pick("headline", "") ?? "",
    skills: pick("skills", []) ?? [],
    hourly_rate: Number(pick("hourlyRate", 0) ?? 0),
    currency: pick("currency", "ETB") ?? "ETB",
    availability: pick("availability", "available") ?? "available",
    portfolio_links: pick("portfolioLinks", []) ?? [],
    categories: pick("categories", []) ?? [],
    onboarding_complete: Boolean(pick("onboardingComplete", false) ?? false),
    gig_count: Number(pick("gigCount", 0) ?? 0),
    updated_at: new Date().toISOString(),
  };

  const { error } = await client.from("freelancer_profiles").upsert(payload);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Recompute gig_count from the actual gig rows so a profile created after
  // the first gig (wizard order) reports the correct count.
  const { count: gigTotal } = await client
    .from("gigs")
    .select("id", { count: "exact", head: true })
    .eq("owner_uid", uid);
  await client
    .from("freelancer_profiles")
    .update({ gig_count: gigTotal ?? 0 })
    .eq("uid", uid);

  return NextResponse.json({ ok: true });
}
