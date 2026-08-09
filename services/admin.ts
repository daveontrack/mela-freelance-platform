import type { AuthUser } from "@/types";
import { db } from "@/lib/adapters";
import type { AdminStats } from "@/lib/adapters/types";

export async function isAdmin(user: AuthUser): Promise<boolean> {
  return db().isAdmin(user);
}

export async function getAdminStats(): Promise<AdminStats> {
  return db().getAdminStats();
}

export async function adminDeleteUser(uid: string): Promise<void> {
  return db().deleteUser(uid);
}
