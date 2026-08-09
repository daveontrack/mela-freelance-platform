import type { Community, CommunityComment, CommunityPost } from "@/types";
import { db } from "@/lib/adapters";

export async function listCommunities(): Promise<Community[]> {
  return db().listCommunities();
}

export async function getCommunity(slug: string): Promise<Community | null> {
  return db().getCommunity(slug);
}

export async function createCommunity(data: Omit<Community, "id">): Promise<void> {
  return db().createCommunity(data);
}

export async function updateCommunity(id: string, patch: Partial<Community>): Promise<void> {
  return db().updateCommunity(id, patch);
}

export async function deleteCommunity(id: string): Promise<void> {
  return db().deleteCommunity(id);
}

/* ---------- community posts ---------- */
export async function listPosts(roomSlug: string): Promise<CommunityPost[]> {
  return db().listPosts(roomSlug);
}

export async function createPost(
  uid: string,
  roomSlug: string,
  data: { title: string; content: string; authorName: string; authorAvatar: string | null }
): Promise<CommunityPost> {
  return db().createPost(uid, roomSlug, data);
}

export async function togglePostLike(postId: string, uid: string): Promise<void> {
  return db().togglePostLike(postId, uid);
}

export async function listComments(postId: string): Promise<CommunityComment[]> {
  return db().listComments(postId);
}

export async function addComment(
  postId: string,
  uid: string,
  data: { authorName: string; authorAvatar: string | null; content: string }
): Promise<void> {
  return db().addComment(postId, uid, data);
}
