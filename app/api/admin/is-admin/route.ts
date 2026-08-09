import { NextRequest, NextResponse } from "next/server";
import { resolveServerUser, isServerAdmin } from "@/lib/server-auth";
import { getServiceClient } from "@/lib/supabase-admin";

export const runtime = "nodejs";

/**
 * GET /api/admin/is-admin
 * Returns whether the verified session user is an application admin.
 * The admin_users table is RLS-restricted to admins, so the check runs
 * server-side against the verified session email.
 */
export async function GET(req: NextRequest) {
  const client = getServiceClient();
  if (!client) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 501 });
  }
  const identity = await resolveServerUser(req);
  if (!identity) {
    return NextResponse.json({ isAdmin: false });
  }
  const admin = await isServerAdmin(identity, client);
  return NextResponse.json({ isAdmin: admin });
}
