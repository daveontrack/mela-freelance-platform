import { NextRequest, NextResponse } from "next/server";
import { resolveServerUser, isServerAdmin } from "@/lib/server-auth";
import { getServiceClient } from "@/lib/supabase-admin";

export const runtime = "nodejs";

/**
 * DELETE /api/admin/delete-user?uid=...
 *
 * Deletes a user's application data. Authorization:
 *  - Admins (listed in admin_users) may delete any other user.
 *  - A regular user may delete only their own account (the Settings flow).
 * The identity is always derived from the verified session (Clerk session or
 * legacy Supabase JWT) — a client-supplied uid is never trusted for auth.
 *
 * Data model:
 *  - conversations.participants is a text[] with no FK, so conversations are
 *    removed explicitly (their messages cascade via conversation_id).
 *  - deleting profiles.uid cascades every other user-owned row
 *    (gigs, freelancer_profiles, follows, waitlists, invoices, messages,
 *    community_posts/comments, hub_feed) through the FK graph.
 *  - profiles no longer references auth.users: in Clerk mode there is no
 *    Supabase auth row at all, and in legacy mode we remove the auth user
 *    explicitly for account revocation.
 */
export async function DELETE(req: NextRequest) {
  const client = getServiceClient();
  if (!client) {
    return NextResponse.json(
      { error: "Supabase is not configured. Deletes are handled locally in demo mode." },
      { status: 501 }
    );
  }

  const identity = await resolveServerUser(req);
  if (!identity) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const uid = new URL(req.url).searchParams.get("uid");
  if (!uid) {
    return NextResponse.json({ error: "Missing uid" }, { status: 400 });
  }

  const isSelf = uid === identity.id;
  const admin = await isServerAdmin(identity, client);
  if (!isSelf && !admin) {
    return NextResponse.json({ error: "Admins only" }, { status: 403 });
  }

  // Legacy Supabase-auth mode: revoke the Supabase auth account so the user
  // cannot sign back in after account deletion (self-delete included). Ignore
  // errors (e.g. already removed) — the application data cleanup below is the
  // source of truth. Never called in Clerk mode (no auth.users row exists).
  if (identity.provider !== "clerk") {
    await client.auth.admin.deleteUser(uid).catch(() => null);
  }

  // Conversations store participant uids in a text[] (no FK) — remove any
  // conversation the user is part of; messages cascade via conversation_id.
  const { data: convs } = await client
    .from("conversations")
    .select("id")
    .contains("participants", [uid]);
  for (const c of (convs ?? []) as Record<string, unknown>[]) {
    await client.from("conversations").delete().eq("id", String(c.id));
  }

  // The profile delete cascades every remaining user-owned row through the FK
  // graph (gigs, freelancer_profiles, follows, waitlists, invoices, messages,
  // posts/comments authored by the user, hub_feed events).
  const { error } = await client.from("profiles").delete().eq("uid", uid);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
