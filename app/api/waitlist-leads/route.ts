import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase-admin";

export const runtime = "nodejs";

const EMAIL_RE = /^\S+@\S+\.\S+$/;

/**
 * POST /api/waitlist-leads  { email }
 * Public waitlist signup. Persists the email with duplicate protection
 * (case-insensitive via lowercasing + unique primary key). Returns whether the
 * row was newly inserted or was a duplicate.
 */
export async function POST(req: NextRequest) {
  const client = getServiceClient();
  if (!client) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 501 });
  }

  const body = (await req.json()) as Record<string, unknown>;
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
  }

  const { data, error } = await client
    .from("waitlist_leads")
    .upsert({ email, source: "web" }, { onConflict: "email", ignoreDuplicates: true })
    .select("email");
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const inserted = (data ?? []).length > 0;
  return NextResponse.json({ ok: inserted, duplicate: !inserted });
}

/**
 * GET /api/waitlist-leads
 * Returns the total number of queued leads (served by the service role because
 * waitlist_leads has no public select policy).
 */
export async function GET() {
  const client = getServiceClient();
  if (!client) {
    return NextResponse.json({ count: 0 });
  }
  const { count } = await client.from("waitlist_leads").select("id", { count: "exact", head: true });
  return NextResponse.json({ count: count ?? 0 });
}
