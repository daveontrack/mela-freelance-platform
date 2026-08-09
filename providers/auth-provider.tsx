"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import type { AuthUser, Profile } from "@/types";
import {
  getSession,
  onAuthChange,
  signInWithGoogle as doSignIn,
  signOut as doSignOut,
} from "@/services/auth";
import * as usersService from "@/services/users";
import { isValidUsername } from "@/lib/utils";
import { isClerkMode, isLocalMode } from "@/lib/adapters";
import { ClerkAuthSync } from "./clerk-auth-sync";

interface AuthContextValue {
  user: AuthUser | null;
  initializing: boolean;
  profile: Profile | null;
  profileLoading: boolean;
  hasProfile: boolean;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  saveUsername: (username: string) => Promise<boolean>;
  localMode: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const clerkMode = isClerkMode();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [initializing, setInitializing] = useState(clerkMode);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const userRef = useRef<AuthUser | null>(null);
  const clerkSignOutRef = useRef<(() => Promise<void>) | null>(null);

  const loadProfile = useCallback(async (u: AuthUser) => {
    setProfileLoading(true);
    try {
      const p = await usersService.getProfile(u.uid);
      setProfile(p);
      setIsAdmin(await isAdminCheck(u));
    } catch {
      setProfile(null);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    if (clerkMode) return;
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    (async () => {
      const u = await getSession();
      if (cancelled) return;
      setUser(u);
      userRef.current = u;
      if (u) await loadProfile(u);
      setInitializing(false);
    })();

    unsubscribe = onAuthChange(async (next) => {
      setUser(next);
      userRef.current = next;
      if (next) {
        await loadProfile(next);
      } else {
        setProfile(null);
        setIsAdmin(false);
      }
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [clerkMode, loadProfile]);

  const handleClerkUser = useCallback(
    async (payload: { user: AuthUser | null; ready: boolean }) => {
      const { user: next, ready } = payload;
      if (!next) {
        setUser(null);
        userRef.current = null;
        setProfile(null);
        setIsAdmin(false);
        if (ready) setInitializing(false);
        return;
      }
      try {
        const existing = await usersService.getProfile(next.uid);
        if (!existing) {
          await usersService.upsertProfile(next.uid, {
            username: "",
            displayName: next.displayName ?? "",
            email: next.email ?? "",
            avatar: next.photoURL ?? null,
            score: 50,
            hubs: ["freelancing"],
          });
        }
      } catch {
        // provisioning must never block sign-in
      }
      setUser(next);
      userRef.current = next;
      await loadProfile(next);
      if (ready) setInitializing(false);
    },
    [loadProfile]
  );

  const onSignOutRef = useCallback((fn: (() => Promise<void>) | null) => {
    clerkSignOutRef.current = fn;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (clerkMode) {
      router.push("/sign-in");
      return;
    }
    const u = await doSignIn();
    setUser(u);
    userRef.current = u;
    await loadProfile(u);
  }, [clerkMode, router, loadProfile]);

  const signOut = useCallback(async () => {
    if (clerkMode) {
      await clerkSignOutRef.current?.();
      setUser(null);
      userRef.current = null;
      setProfile(null);
      setIsAdmin(false);
      router.push("/");
      return;
    }
    await doSignOut();
    setUser(null);
    userRef.current = null;
    setProfile(null);
    setIsAdmin(false);
  }, [clerkMode, router]);

  const refreshProfile = useCallback(async () => {
    const u = userRef.current;
    if (u) await loadProfile(u);
  }, [loadProfile]);

  const saveUsername = useCallback(
    async (username: string): Promise<boolean> => {
      const u = userRef.current;
      if (!u) return false;
      if (!isValidUsername(username)) return false;
      const available = await usersService.isUsernameAvailable(u.uid, username);
      if (!available) return false;
      await usersService.upsertProfile(u.uid, {
        username: username.toLowerCase(),
        displayName: username,
        score: 50,
        hubs: ["freelancing"],
      });
      await loadProfile(u);
      return true;
    },
    [loadProfile]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      initializing,
      profile,
      profileLoading,
      hasProfile: Boolean(profile?.username),
      isAdmin,
      signInWithGoogle,
      signOut,
      refreshProfile,
      saveUsername,
      localMode: !clerkMode && isLocalMode(),
    }),
    [user, initializing, profile, profileLoading, isAdmin, signInWithGoogle, signOut, refreshProfile, saveUsername, clerkMode]
  );

  return (
    <AuthContext.Provider value={value}>
      {clerkMode && <ClerkAuthSync onUser={handleClerkUser} onSignOutRef={onSignOutRef} />}
      {children}
    </AuthContext.Provider>
  );
}

let adminCache: Record<string, boolean> = {};

async function isAdminCheck(u: AuthUser): Promise<boolean> {
  if (adminCache[u.uid] !== undefined) return adminCache[u.uid];
  const { isAdmin } = await import("@/services/admin");
  const result = await isAdmin(u);
  adminCache[u.uid] = result;
  return result;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
