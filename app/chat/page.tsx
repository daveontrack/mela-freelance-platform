"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageSquare, Search, Send } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { useMessaging } from "@/hooks/use-ecosystem";
import * as usersService from "@/services/users";
import { SimpleHeader } from "@/components/layout/headers";
import { AmbientGlows } from "@/components/layout/effects";
import { Spinner } from "@/components/ui/spinner";
import { timeAgo } from "@/lib/utils";
import type { Profile } from "@/types";
import { cn } from "@/lib/utils";

export default function ChatPage() {
  const router = useRouter();
  const { user, profile, initializing } = useAuth();
  const { conversations, activeId, messages, selectConversation, clearActive, send, loading } = useMessaging();
  const [users, setUsers] = useState<Record<string, Profile>>({});
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initializing) return;
    if (!user) router.replace("/");
    usersService.listUsers().then((list) => {
      const map: Record<string, Profile> = {};
      for (const u of list) map[u.uid] = u;
      setUsers(map);
    });
  }, [initializing, user, router]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, activeId]);

  if (initializing || !user || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#020203]">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  const otherName = (uid: string) => users[uid]?.displayName ?? users[uid]?.username ?? "MELA member";
  const otherAvatar = (uid: string) => users[uid]?.avatar ?? users[uid]?.username?.charAt(0)?.toUpperCase() ?? "?";
  const otherUsername = (uid: string) => `@${users[uid]?.username ?? "member"}`;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) => {
      const o = c.otherUserId ?? "";
      return (
        otherName(o).toLowerCase().includes(q) ||
        otherUsername(o).toLowerCase().includes(q)
      );
    });
  }, [conversations, query]); // eslint-disable-line react-hooks/exhaustive-deps

  const active = conversations.find((c) => c.id === activeId);

  const sendMsg = async () => {
    const content = draft.trim();
    if (!content || !activeId) return;
    setDraft("");
    try {
      await send(content);
    } catch {
      setDraft(content);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#020203] text-[var(--color-ink)]">
      <AmbientGlows />
      <SimpleHeader backTo="/dashboard" />
      <main className="relative mx-auto flex h-[calc(100dvh-72px)] max-w-6xl flex-col px-4 pt-6 sm:px-6">
        <div className="glass-soft flex min-h-0 flex-1 overflow-hidden rounded-3xl">
          {/* List */}
          <div className={cn("flex w-full flex-col border-r border-white/[0.05] lg:w-[340px] lg:shrink-0", activeId && "hidden lg:flex")}>
            <div className="flex items-center justify-between px-5 pb-3 pt-5">
              <h2 className="font-display text-xl font-light text-[#f4f1ea]">Messages</h2>
              <span className="rounded-full bg-[#c9a86a]/10 px-2.5 py-1 font-mono text-[9px] uppercase tracking-widest text-[#c9a86a]">
                {conversations.reduce((n, c) => n + c.unread, 0)} unread
              </span>
            </div>
            <div className="px-4 pb-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/30" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search conversations"
                  className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.03] pl-9 pr-3 font-sans text-[12px] text-[#f4f1ea] outline-none transition placeholder:text-white/25 focus:border-[#c9a86a]/60"
                />
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto pb-3">
              {loading ? (
                <div className="flex justify-center py-12">
                  <Spinner className="h-6 w-6" />
                </div>
              ) : filtered.length === 0 ? (
                <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
                  <MessageSquare className="h-6 w-6 text-white/20" />
                  <p className="font-sans text-[12px] text-white/35">No conversations yet.</p>
                  <p className="font-sans text-[11px] font-light text-white/25">
                    Message someone from the marketplace or a room.
                  </p>
                </div>
              ) : (
                filtered.map((c) => {
                  const o = c.otherUserId ?? "";
                  return (
                    <button
                      key={c.id}
                      onClick={() => void selectConversation(c.id)}
                      className={cn(
                        "flex w-full items-center gap-3 px-4 py-3.5 text-left transition",
                        c.id === activeId ? "bg-[#c9a86a]/8" : "hover:bg-white/[0.03]"
                      )}
                    >
                      <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-base">
                        {otherAvatar(o)}
                        <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#0a090b] bg-emerald-400" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-sans text-[13px] font-medium text-[#f4f1ea]">
                            {otherName(o)}
                          </span>
                          {c.lastMessageAt && (
                            <span className="shrink-0 font-mono text-[8px] tracking-widest text-white/30">
                              {timeAgo(c.lastMessageAt)}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center justify-between gap-2">
                          <p className="truncate font-sans text-[11px] font-light text-white/40">
                            {c.lastMessage ?? "Say hello"}
                          </p>
                          {c.unread > 0 && (
                            <span className="flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-[#c9a86a] px-1 font-mono text-[9px] font-bold text-black">
                              {c.unread}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Thread */}
          {active ? (
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-center gap-3 border-b border-white/[0.05] px-5 py-3.5">
                <button onClick={clearActive} className="lg:hidden" aria-label="Back">
                  <span className="text-white/50">←</span>
                </button>
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-sm">
                  {otherAvatar(active.otherUserId ?? "")}
                </span>
                <div>
                  <p className="font-sans text-[13px] font-medium text-[#f4f1ea]">
                    {otherName(active.otherUserId ?? "")}
                  </p>
                  <p className="font-mono text-[9px] tracking-[0.2em] text-white/30">
                    {otherUsername(active.otherUserId ?? "")}
                  </p>
                </div>
              </div>
              <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
                <div className="flex flex-col gap-2">
                  {messages.length === 0 ? (
                    <p className="py-12 text-center font-sans text-[12px] text-white/30">
                      This is the start of your conversation.
                    </p>
                  ) : (
                    messages.map((m) => {
                      const mine = m.sender_id === user.uid;
                      return (
                        <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                          <div
                            className={cn(
                              "max-w-[75%] rounded-2xl px-4 py-2.5",
                              mine
                                ? "rounded-br-md border border-[#c9a86a]/30 bg-[#c9a86a]/15"
                                : "rounded-bl-md border border-white/[0.07] bg-white/[0.04]"
                            )}
                          >
                            <p className="font-sans text-[13px] font-light leading-relaxed text-[#f4f1ea]">
                              {m.content}
                            </p>
                            <p className={cn("mt-1 font-mono text-[8px] tracking-widest", mine ? "text-[#c9a86a]/60" : "text-white/25")}>
                              {timeAgo(m.createdAt)}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
              <div className="border-t border-white/[0.05] p-4">
                <div className="flex items-center gap-2">
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && void sendMsg()}
                    placeholder={`Message ${otherName(active.otherUserId ?? "")}...`}
                    className="h-11 flex-1 rounded-xl border border-white/10 bg-white/[0.03] px-4 font-sans text-[13px] text-[#f4f1ea] outline-none transition placeholder:text-white/25 focus:border-[#c9a86a]/60"
                  />
                  <button
                    onClick={() => void sendMsg()}
                    disabled={!draft.trim()}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-black transition hover:brightness-110 disabled:opacity-40"
                    style={{ background: "linear-gradient(90deg, #c9a86a, #e6cca0)" }}
                    aria-label="Send"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="hidden flex-1 flex-col items-center justify-center gap-4 lg:flex">
              <span className="flex h-16 w-16 items-center justify-center rounded-3xl border border-[#c9a86a]/20 bg-[#c9a86a]/5">
                <MessageSquare className="h-7 w-7 text-[#c9a86a]" />
              </span>
              <p className="font-sans text-[13px] text-white/40">Select a conversation to start chatting.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
