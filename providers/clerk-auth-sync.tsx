"use client";

import { useEffect, useRef } from "react";
import { useUser, useClerk } from "@clerk/nextjs";
import type { AuthUser } from "@/types";

export interface ClerkSyncPayload {
  user: AuthUser | null;
  ready: boolean;
}

/**
 * Bridges Clerk's session into the app's auth context.
 *
 * Rendered only when Clerk is configured (see auth-provider). It maps the
 * Clerk user to an AuthUser (uid = Clerk user id) and reports it up to the
 * provider, which provisions the matching Profile row and loads it. Sign-out
 * is delegated to Clerk via the sign-out ref.
 */
export function ClerkAuthSync({
  onUser,
  onSignOutRef,
}: {
  onUser: (payload: ClerkSyncPayload) => Promise<void>;
  onSignOutRef: (fn: (() => Promise<void>) | null) => void;
}) {
  const { isLoaded, isSignedIn, user } = useUser();
  const { signOut } = useClerk();
  const lastKey = useRef<string | null>(null);

  useEffect(() => {
    onSignOutRef(isLoaded ? signOut : null);
  }, [isLoaded, signOut, onSignOutRef]);

  useEffect(() => {
    if (!isLoaded) return;
    const key = isSignedIn && user ? user.id : "__anon__";
    if (lastKey.current === key) return;
    lastKey.current = key;

    void (async () => {
      if (!isSignedIn || !user) {
        await onUser({ user: null, ready: true });
        return;
      }
      const primary =
        user.primaryEmailAddress?.emailAddress ?? user.emailAddresses?.[0]?.emailAddress ?? null;
      const authUser: AuthUser = {
        uid: user.id,
        email: primary,
        displayName: user.fullName ?? user.username ?? (primary ? primary.split("@")[0] : null),
        photoURL: user.imageUrl,
        avatarUrl: user.imageUrl,
      };
      await onUser({ user: authUser, ready: true });
    })();
  }, [isLoaded, isSignedIn, user, onUser]);

  return null;
}
