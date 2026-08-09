import { NextRequest, NextResponse } from "next/server";
import { resolveServerUser } from "@/lib/server-auth";
import { getServiceClient } from "@/lib/supabase-admin";

export const runtime = "nodejs";

interface Params {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/posts/[id]/comments
 * Adds a comment to a post and refreshes the post's comment_count.
 * Body: { content, authorName?, authorAvatar? }
 */
export async function POST(req: NextRequest, { params }: Params) {
  const client = getServiceClient();
  if (!client) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 501 });
  }
  const identity = await resolveServerUser(req);
  if (!identity) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const { id } = await params;

  const body = (await req.json()) as Record<string, unknown>;
  const content = typeof body.content === "string" ? body.content.trim() : "";
  if (!content) {
    return NextResponse.json({ error: "Comment cannot be empty." }, { status: 400 });
  }

  const post = await client.from("community_posts").select("id").eq("id", id).maybeSingle();
  if (!post.data) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  const profile = await client.from("profiles").select("username, display_name, avatar").eq("uid", identity.id).maybeSingle();
  const p = (profile.data as Record<string, unknown> | null) ?? {};
  const authorName =
    typeof body.authorName === "string" && body.authorName
      ? body.authorName
      : String(p.display_name || p.username || identity.email?.split("@")[0] || "Member");
  const authorAvatar =
    typeof body.authorAvatar === "string" ? body.authorAvatar : p.avatar ? String(p.avatar) : null;

  const { error } = await client.from("community_comments").insert({
    post_id: id,
    uid: identity.id,
    author_name: authorName,
    author_avatar: authorAvatar,
    content,
  });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const { count } = await client.from("community_comments").select("id", { count: "exact", head: true }).eq("post_id", id);
  await client.from("community_posts").update({ comment_count: count ?? 0 }).eq("id", id);

  return NextResponse.json({ ok: true });
}
