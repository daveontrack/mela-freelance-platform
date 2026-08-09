import { NextRequest, NextResponse } from "next/server";
import { resolveServerUser } from "@/lib/server-auth";
import { getServiceClient } from "@/lib/supabase-admin";
import type { CommunityPost } from "@/types";

export const runtime = "nodejs";

function mapPost(r: Record<string, unknown>): CommunityPost {
  return {
    id: String(r.id),
    roomSlug: String(r.room_slug),
    uid: String(r.uid),
    authorName: String(r.author_name),
    authorAvatar: r.author_avatar ? String(r.author_avatar) : null,
    title: String(r.title),
    content: String(r.content),
    likeCount: Number(r.like_count ?? 0),
    likedBy: (r.liked_by as string[]) ?? [],
    commentCount: Number(r.comment_count ?? 0),
    createdAt: String(r.created_at ?? new Date().toISOString()),
  };
}

/**
 * POST /api/posts
 * Creates a community post. uid is always the verified session user.
 * Body: { roomSlug, title, content, authorName?, authorAvatar? }
 */
export async function POST(req: NextRequest) {
  const client = getServiceClient();
  if (!client) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 501 });
  }
  const identity = await resolveServerUser(req);
  if (!identity) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const body = (await req.json()) as Record<string, unknown>;
  const roomSlug = typeof body.roomSlug === "string" ? body.roomSlug : "";
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const content = typeof body.content === "string" ? body.content.trim() : "";
  if (!roomSlug || !title || !content) {
    return NextResponse.json({ error: "roomSlug, title, and content are required." }, { status: 400 });
  }

  const profile = await client.from("profiles").select("username, display_name, avatar").eq("uid", identity.id).maybeSingle();
  const p = (profile.data as Record<string, unknown> | null) ?? {};
  const authorName =
    typeof body.authorName === "string" && body.authorName
      ? body.authorName
      : String(p.display_name || p.username || identity.email?.split("@")[0] || "Member");
  const authorAvatar =
    typeof body.authorAvatar === "string" ? body.authorAvatar : p.avatar ? String(p.avatar) : null;

  const { data, error } = await client
    .from("community_posts")
    .insert({
      room_slug: roomSlug,
      uid: identity.id,
      author_name: authorName,
      author_avatar: authorAvatar,
      title,
      content,
      like_count: 0,
      liked_by: [],
      comment_count: 0,
    })
    .select("*")
    .single();
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(mapPost(data as Record<string, unknown>));
}
