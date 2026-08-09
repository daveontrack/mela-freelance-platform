import { NextRequest, NextResponse } from "next/server";
import { resolveServerUser } from "@/lib/server-auth";
import { getServiceClient } from "@/lib/supabase-admin";

export const runtime = "nodejs";

interface Params {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/posts/[id]/like
 * Toggles the verified session user's like on a post and updates like_count.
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

  const { data: post } = await client.from("community_posts").select("liked_by").eq("id", id).maybeSingle();
  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }
  const likedBy = (((post as Record<string, unknown>).liked_by as string[]) ?? []).slice();
  const idx = likedBy.indexOf(identity.id);
  const liked = idx < 0;
  if (liked) likedBy.push(identity.id);
  else likedBy.splice(idx, 1);

  const { error } = await client
    .from("community_posts")
    .update({ liked_by: likedBy, like_count: likedBy.length })
    .eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ liked, likeCount: likedBy.length });
}
