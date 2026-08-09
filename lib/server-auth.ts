import "server-only";
import { NextRequest } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";
import { isClerkMode } from "@/lib/adapters";
import { getServiceClient } from "@/lib/supabase-admin";

export interface ServerUser {
  id: string;
  email: string | null;
  provider: "clerk" | "supabase";
}

/**
 * Resolves the authenticated caller for a server-side request.
 *
 * - Clerk mode → the Clerk session is read from the request cookie via `auth()`.
 *   The user id always comes from the server session, never from the request body.
 * - Legacy Supabase-auth mode → a Supabase session JWT is expected in the
 *   Authorization header and verified with `auth.getUser(token)`.
 *
 * Returns null when the caller is not authenticated. Callers that pass a
 * client-supplied uid are never trusted — the identity below is authoritative.
 */
export async function resolveServerUser(req: NextRequest): Promise<ServerUser | null> {
  if (isClerkMode()) {
    const { userId } = await auth();
    if (!userId) return null;
    try {
      const clerk = await clerkClient();
      const clerkUser = await clerk.users.getUser(userId);
      const email =
        clerkUser.primaryEmailAddress?.emailAddress ??
        clerkUser.emailAddresses?.[0]?.emailAddress ??
        null;
      return { id: userId, email, provider: "clerk" };
    } catch {
      return { id: userId, email: null, provider: "clerk" };
    }
  }

  const authHeader = req.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) return null;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;

  const authClient = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await authClient.auth.getUser(token);
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? null, provider: "supabase" };
}

/**
 * Server-side admin check against the application's admin list.
 * The email comes from the verified session, never from the request body.
 */
export async function isServerAdmin(identity: ServerUser, client: ReturnType<typeof getServiceClient>): Promise<boolean> {
  if (!identity.email) return false;
  if (!client) return false;
  const { data } = await client
    .from("admin_users")
    .select("email")
    .eq("email", identity.email.toLowerCase())
    .maybeSingle();
  return Boolean(data);
}
