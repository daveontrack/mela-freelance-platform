import type { Conversation, Message } from "@/types";
import { db } from "@/lib/adapters";

export async function getOrCreateConversation(a: string, b: string): Promise<Conversation> {
  return db().getOrCreateConversation(a, b);
}

export async function listConversations(uid: string): Promise<Conversation[]> {
  return db().listConversations(uid);
}

export async function getMessages(conversationId: string): Promise<Message[]> {
  return db().getMessages(conversationId);
}

export async function sendMessage(
  conversationId: string,
  senderId: string,
  content: string,
  recipients: string[]
): Promise<void> {
  return db().sendMessage(conversationId, senderId, content, recipients);
}

export function onMessages(
  conversationId: string,
  callback: (messages: Message[]) => void
): () => void {
  return db().onMessages(conversationId, callback);
}

export async function markConversationRead(conversationId: string, uid: string): Promise<void> {
  return db().markConversationRead(conversationId, uid);
}
