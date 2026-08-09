import { NextRequest, NextResponse } from "next/server";
import { resolveServerUser } from "@/lib/server-auth";
import { getServiceClient } from "@/lib/supabase-admin";

export const runtime = "nodejs";

/**
 * POST /api/profile/avatar
 * Server-only avatar upload.
 *
 * The authenticated identity is resolved server-side from the Clerk session
 * (or, in legacy Supabase-auth mode, from the verified Supabase JWT). The uid
 * is NEVER taken from the request body or query, so a user cannot upload into
 * someone else's avatar folder. The storage path is scoped to the
 * authenticated user's application identity: avatars/{uid}/...
 */
export async function POST(req: NextRequest) {
  const client = getServiceClient();
  if (!client) {
    return NextResponse.json(
      { error: "Supabase is not configured. Avatar uploads are handled locally in demo mode." },
      { status: 501 }
    );
  }

  const identity = await resolveServerUser(req);
  if (!identity) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const uid = identity.id;

  // Ensure the application user row exists so the avatar update targets it.
  const { data: existing } = await client
    .from("profiles")
    .select("uid")
    .eq("uid", uid)
    .maybeSingle();
  if (!existing) {
    const email = identity.email ?? "";
    const displayName = email ? email.split("@")[0] : "MELA Builder";
    await client.from("profiles").upsert({
      uid,
      username: "",
      display_name: displayName,
      email,
      avatar: null,
      score: 50,
      hubs: ["freelancing"],
    });
  }

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file" }, { status: 400 });
  }
  if (file.size > 4 * 1024 * 1024) {
    return NextResponse.json({ error: "Image must be smaller than 4MB" }, { status: 413 });
  }

  const ext = file.name.split(".").pop()?.toLowerCase() ?? "png";
  const path = `${uid}/${crypto.randomUUID()}.${ext}`;
  const { error: uploadError } = await client.storage
    .from("avatars")
    .upload(path, file, { contentType: file.type, upsert: true });
  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  const { data: publicUrl } = client.storage.from("avatars").getPublicUrl(path);
  const { error: updateError } = await client
    .from("profiles")
    .update({ avatar: publicUrl.publicUrl })
    .eq("uid", uid);
  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  return NextResponse.json({ url: publicUrl.publicUrl });
}
