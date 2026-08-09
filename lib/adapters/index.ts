import type { DataAdapter } from "./types";
import { LocalAdapter } from "./local";
import { SupabaseAdapter } from "./supabase";

let adapter: DataAdapter | null = null;

function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

/**
 * The single data adapter for the whole app.
 *
 * - When NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY are set → Supabase.
 * - Otherwise a fully functional local adapter (persisted in localStorage, seeded
 *   with demo users/gigs) is used so the entire product works without credentials.
 */
export function getAdapter(): DataAdapter {
  if (!adapter) {
    if (isSupabaseConfigured()) {
      adapter = new SupabaseAdapter(
        process.env.NEXT_PUBLIC_SUPABASE_URL as string,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string
      );
    } else {
      adapter = new LocalAdapter();
    }
  }
  return adapter;
}

export function db(): DataAdapter {
  return getAdapter();
}

export function isLocalMode(): boolean {
  return !isSupabaseConfigured();
}

export function isClerkMode(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
}

export type { DataAdapter };
