import { NextRequest, NextResponse } from "next/server";
import { resolveServerUser } from "@/lib/server-auth";
import { getServiceClient } from "@/lib/supabase-admin";

export const runtime = "nodejs";

interface Params {
  params: Promise<{ conversationId: string }>;
}

async function assertParticipant(
  client: NonNullable<ReturnType<typeof getServiceClient>>,
  conversationId: string,
  uid: string
): Promise<NextResponse | null> {
  const { data } = await client.from("conversations").select("participants").eq("id", conversationId).maybeSingle();
  if (!data) {
    return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  }
  const participants = ((data as Record<string, unknown>).participants as string[]) ?? [];
  if (!participants.includes(uid)) {
    return NextResponse.json({ error: "Not a participant" }, { status: 403 });
  }
  return null;
}

/**
 * GET /api/messages/[conversationId]
 * Returns the messages in a conversation, restricted to participants.
 */
export async function GET(req: NextRequest, { params }: Params) {
  const client = getServiceClient();
  if (!client) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 501 });
  }
  const identity = await resolveServerUser(req);
  if (!identity) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const { conversationId } = await params;

  const denied = await assertParticipant(client, conversationId, identity.id);
  if (denied) return denied;

  const { data, error } = await client
    .from("messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  const messages = ((data ?? []) as Record<string, unknown>[]).map((r) => ({
    id: String(r.id),
    conversation_id: String(r.conversation_id),
    sender_id: String(r.sender_id),
    content: String(r.content),
    createdAt: String(r.created_at ?? new Date().toISOString()),
    read_at: r.read_at ? String(r.read_at) : null,
  }));
  return NextResponse.json(messages);
}

/**
 * POST /api/messages/[conversationId]  { content }
 * Sends a message into the conversation. The sender is the verified session
 * user and recipients are derived server-side from the conversation's
 * participants — the client-supplied sender/recipients are never trusted.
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
  const { conversationId } = await params;

  const denied = await assertParticipant(client, conversationId, identity.id);
  if (denied) return denied;

  const body = (await req.json()) as Record<string, unknown>;
  const content = typeof body.content === "string" ? body.content.trim() : "";
  if (!content) {
    return NextResponse.json({ error: "Message cannot be empty." }, { status: 400 });
  }

  const { data: conv } = await client.from("conversations").select("participants").eq("id", conversationId).maybeSingle();
  const participants = ((conv as Record<string, unknown> | null)?.participants as string[]) ?? [];
  const recipients = participants.filter((p) => p !== identity.id);

  const { error: msgError } = await client.from("messages").insert({
    conversation_id: conversationId,
    sender_id: identity.id,
    content,
    recipients,
  });
  if (msgError) {
    return NextResponse.json({ error: msgError.message }, { status: 500 });
  }
  await client
    .from("conversations")
    .update({ last_message: content, last_message_at: new Date().toISOString(), last_sender_id: identity.id })
    .eq("id", conversationId);

  return NextResponse.json({ ok: true });
}

/**
 * PATCH /api/messages/[conversationId]
 * Marks all incoming messages as read for the verified session user.
 */
export async function PATCH(req: NextRequest, { params }: Params) {
  const client = getServiceClient();
  if (!client) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 501 });
  }
  const identity = await resolveServerUser(req);
  if (!identity) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const { conversationId } = await params;

  const denied = await assertParticipant(client, conversationId, identity.id);
  if (denied) return denied;

  const { error } = await client
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("conversation_id", conversationId)
    .neq("sender_id", identity.id)
    .is("read_at", null);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
