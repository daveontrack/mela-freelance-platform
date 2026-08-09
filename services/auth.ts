import type { AuthUser } from "@/types";
import { db } from "@/lib/adapters";

export async function signInWithGoogle(): Promise<AuthUser> {
  return db().signInWithGoogle();
}

export async function signOut(): Promise<void> {
  return db().signOut();
}

export async function getSession(): Promise<AuthUser | null> {
  return db().getSession();
}

export function onAuthChange(callback: (user: AuthUser | null) => void): () => void {
  return db().onAuthChange(callback);
}
