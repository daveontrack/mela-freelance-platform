import type { HubKey, Profile } from "@/types";
import { db } from "@/lib/adapters";

export async function getProfile(uid: string): Promise<Profile | null> {
  return db().getProfile(uid);
}

export async function getProfileByUsername(username: string): Promise<Profile | null> {
  return db().getProfileByUsername(username);
}

export async function upsertProfile(uid: string, patch: Partial<Profile>): Promise<Profile> {
  return db().upsertProfile(uid, patch);
}

export async function listUsers(): Promise<Profile[]> {
  return db().listUsers();
}

export async function isUsernameAvailable(uid: string, username: string): Promise<boolean> {
  return db().isUsernameAvailable(uid, username);
}

export async function deleteUser(uid: string): Promise<void> {
  return db().deleteUser(uid);
}

/* ---------- follows ---------- */
export async function follow(followerId: string, followingId: string): Promise<void> {
  return db().follow(followerId, followingId);
}

export async function unfollow(followerId: string, followingId: string): Promise<void> {
  return db().unfollow(followerId, followingId);
}

export async function listFollowers(uid: string): Promise<Profile[]> {
  return db().listFollowers(uid);
}

export async function listFollowing(uid: string): Promise<Profile[]> {
  return db().listFollowing(uid);
}

/* ---------- waitlists ---------- */
export async function joinWaitlist(userId: string, hub: HubKey): Promise<void> {
  return db().joinWaitlist(userId, hub);
}

export async function leaveWaitlist(userId: string, hub: HubKey): Promise<void> {
  return db().leaveWaitlist(userId, hub);
}

export async function getWaitlists(userId: string): Promise<HubKey[]> {
  return db().getWaitlists(userId);
}

export async function getWaitlistCounts(): Promise<Record<HubKey, number>> {
  return db().getWaitlistCounts();
}

/* ---------- public waitlist leads ---------- */
export async function submitWaitlistLead(
  email: string
): Promise<{ ok: boolean; duplicate: boolean }> {
  return db().submitWaitlistLead(email);
}

export async function getWaitlistLeadCount(): Promise<number> {
  return db().getWaitlistLeadCount();
}

/* ---------- files ---------- */
export async function uploadAvatar(uid: string, file: File): Promise<string> {
  return db().uploadAvatar(uid, file);
}
