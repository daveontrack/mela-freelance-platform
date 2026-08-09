import { NextRequest, NextResponse } from "next/server";
import { resolveServerUser } from "@/lib/server-auth";
import { getServiceClient } from "@/lib/supabase-admin";

export const runtime = "nodejs";

/**
 * GET /api/messages
 * Lists the verified session user's conversations. Served by the service
 * client because RLS scopes conversation reads to auth.uid.
 */
export async function GET(req: NextRequest) {
  const client = getServiceClient();
  if (!client) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 501 });
  }
  const identity = await resolveServerUser(req);
  if (!identity) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const uid = identity.id;

  const { data, error } = await client
    .from("conversations")
    .select("*")
    .contains("participants", [uid])
    .order("last_message_at", { ascending: false });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  const conversations = ((data ?? []) as Record<string, unknown>[]).map((r) => {
    const participants = (r.participants as string[]) ?? [];
    return {
      id: String(r.id),
      participants,
      lastMessage: r.last_message ? String(r.last_message) : undefined,
      lastMessageAt: r.last_message_at ? String(r.last_message_at) : undefined,
      lastSenderId: r.last_sender_id ? String(r.last_sender_id) : undefined,
      otherUserId: participants.find((p) => p !== uid),
    };
  });
  return NextResponse.json(conversations);
}

/**
 * POST /api/messages  { otherUserId, content }
 * Gets or creates the DM conversation with another member and sends a message.
 * Both participants are constrained to the verified session user and the
 * requested other user — arbitrary participants cannot be spoofed.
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
  const uid = identity.id;

  const body = (await req.json()) as Record<string, unknown>;
  const otherUserId = typeof body.otherUserId === "string" ? body.otherUserId : "";
  const content = typeof body.content === "string" ? body.content.trim() : "";
  if (!otherUserId) {
    return NextResponse.json({ error: "Missing otherUserId" }, { status: 400 });
  }
  if (otherUserId === uid) {
    return NextResponse.json({ error: "You cannot message yourself." }, { status: 400 });
  }
  if (!content) {
    return NextResponse.json({ error: "Message cannot be empty." }, { status: 400 });
  }

  const target = await client.from("profiles").select("uid").eq("uid", otherUserId).maybeSingle();
  if (!target.data) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const { data: existing } = await client
    .from("conversations")
    .select("*")
    .contains("participants", [uid, otherUserId])
    .maybeSingle();

  let conversationId: string;
  if (existing) {
    conversationId = String((existing as Record<string, unknown>).id);
  } else {
    const { data: created, error: createError } = await client
      .from("conversations")
      .insert({ participants: [uid, otherUserId] })
      .select("*")
      .single();
    if (createError) {
      return NextResponse.json({ error: createError.message }, { status: 500 });
    }
    conversationId = String((created as Record<string, unknown>).id);
  }

  const now = new Date().toISOString();
  const { error: msgError } = await client.from("messages").insert({
    conversation_id: conversationId,
    sender_id: uid,
    content,
    recipients: [otherUserId],
  });
  if (msgError) {
    return NextResponse.json({ error: msgError.message }, { status: 500 });
  }
  await client
    .from("conversations")
    .update({ last_message: content, last_message_at: now, last_sender_id: uid })
    .eq("id", conversationId);

  return NextResponse.json({ id: conversationId });
}
