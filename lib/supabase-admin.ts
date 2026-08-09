import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/**
 * Service-role Supabase client for server-side data operations.
 *
 * SECURITY: this file is marked `server-only`. It must never be imported from
 * a client component, and SUPABASE_SERVICE_ROLE_KEY is never exposed through a
 * NEXT_PUBLIC_ variable. Authorization for every operation that uses this
 * client is performed in application/server code against the verified session.
 */
export function getServiceClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  if (!client) {
    client = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return client;
}
