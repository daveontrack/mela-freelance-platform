"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, Lock, MessageCircle, Send } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { useCommunities, useRoomFeed } from "@/hooks/use-ecosystem";
import * as usersService from "@/services/users";
import { SimpleHeader } from "@/components/layout/headers";
import { AmbientGlows } from "@/components/layout/effects";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { timeAgo } from "@/lib/utils";
import { cn } from "@/lib/utils";

export default function CommunityRoomPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = params.slug;
  const { user, profile, initializing } = useAuth();
  const { rooms, joined, toggleJoin } = useCommunities();
  const { loading, posts, comments, selectRoom, createPost, toggleLike, loadComments, addComment } = useRoomFeed();

  const [joining, setJoining] = useState(false);
  const [hubCounts, setHubCounts] = useState<Record<string, number>>({});
  const [draftTitle, setDraftTitle] = useState("");
  const [draftContent, setDraftContent] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [openComments, setOpenComments] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const room = useMemo(() => rooms.find((r) => r.slug === slug) ?? null, [rooms, slug]);

  useEffect(() => {
    if (initializing) return;
    if (!user) {
      router.replace("/");
      return;
    }
    if (slug) void selectRoom(slug);
    // Real member count = joined waitlists for this hub (the authoritative,
    // live value — member_count is the static seed fallback).
    usersService
      .getWaitlistCounts()
      .then(setHubCounts)
      .catch(() => {});
  }, [initializing, user, slug, selectRoom, router]);

  const isJoined = joined.includes(slug as never);

  if (initializing || !user || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#020203]">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  const handleJoin = async () => {
    setJoining(true);
    try {
      await toggleJoin(slug);
      toast({ title: isJoined ? "Left the room" : "Welcome to the room", description: isJoined ? "You can rejoin anytime." : `You're now in ${room?.title ?? "the room"}.` });
    } finally {
      setJoining(false);
    }
  };

  const publish = async () => {
    if (!draftTitle.trim() && !draftContent.trim()) {
      toast({ title: "Empty post", description: "Say something worth sharing." });
      return;
    }
    setPublishing(true);
    try {
      await createPost({
        title: draftTitle.trim() || draftContent.trim().slice(0, 60),
        content: draftContent.trim(),
      });
      setDraftTitle("");
      setDraftContent("");
      toast({ title: "Posted", description: "Your voice is in the room." });
    } finally {
      setPublishing(false);
    }
  };

  const submitComment = async (postId: string) => {
    const content = (commentDrafts[postId] ?? "").trim();
    if (!content) return;
    await addComment(postId, content);
    setCommentDrafts((d) => ({ ...d, [postId]: "" }));
  };

  return (
    <div className="relative min-h-screen bg-[#020203] text-[var(--color-ink)]">
      <AmbientGlows />
      <SimpleHeader backTo="/dashboard" />
      <main className="relative mx-auto max-w-4xl px-4 pb-24 sm:px-6">
        {!room ? (
          <div className="flex justify-center py-32">
            <Spinner className="h-8 w-8" />
          </div>
        ) : (
          <>
            {/* Room hero */}
            <div className="relative mt-10 overflow-hidden rounded-3xl border border-[#c9a86a]/20 bg-gradient-to-br from-[#c9a86a]/10 to-transparent p-8">
              <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full opacity-30 blur-3xl" style={{ background: "radial-gradient(circle, #c9a86a, transparent 70%)" }} />
              <div className="relative flex flex-wrap items-start justify-between gap-6">
                <div className="flex items-start gap-4">
                  <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#c9a86a]/30 bg-[#c9a86a]/10 text-3xl">
                    {room.emoji ?? "🏛️"}
                  </span>
                  <div>
                    <h1 className="font-display text-3xl font-light text-[#f4f1ea]">{room.title}</h1>
                    {room.tagline && <p className="mt-1 font-sans text-[13px] font-light italic text-[#c9a86a]/80">"{room.tagline}"</p>}
                    <p className="mt-3 max-w-lg font-sans text-[12px] font-light leading-relaxed text-white/50">
                      {room.description}
                    </p>
                    <p className="mt-3 font-mono text-[9px] uppercase tracking-[0.3em] text-white/35">
                      {(hubCounts[slug] ?? room.member_count).toLocaleString()} members · room open
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleJoin}
                  disabled={joining}
                  className={cn(
                    "flex h-11 items-center justify-center gap-2 rounded-xl px-6 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] transition disabled:opacity-50",
                    isJoined
                      ? "border border-[#c9a86a]/40 bg-[#c9a86a]/10 text-[#c9a86a] hover:border-[#c9a86a]/70"
                      : "text-black hover:brightness-110"
                  )}
                  style={isJoined ? undefined : { background: "linear-gradient(90deg, #c9a86a, #e6cca0)" }}
                >
                  {joining ? <Spinner className="h-4 w-4 text-current" /> : isJoined ? "Joined" : "Join room"}
                </button>
              </div>
            </div>

            {room.pillars && (
              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                {room.pillars.map((p) => (
                  <div key={p.title} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
                    <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-[#c9a86a]">{p.title}</p>
                    <p className="mt-2 font-sans text-[11px] font-light leading-relaxed text-white/50">{p.body}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Gate for not-yet-joined rooms */}
            {!isJoined && slug !== "freelancing" ? (
              <div className="mt-10 flex flex-col items-center gap-4 rounded-3xl border border-dashed border-white/10 py-24 text-center">
                <Lock className="h-8 w-8 text-[#c9a86a]/70" />
                <p className="max-w-sm font-sans text-[13px] font-light leading-relaxed text-white/50">
                  This room is members-only. Join to see what's being discussed and take part.
                </p>
                <button
                  onClick={handleJoin}
                  disabled={joining}
                  className="rounded-xl px-6 py-3 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-black transition hover:brightness-110 disabled:opacity-50"
                  style={{ background: "linear-gradient(90deg, #c9a86a, #e6cca0)" }}
                >
                  {joining ? "Joining..." : "Join the room"}
                </button>
              </div>
            ) : (
              <>
                {/* Composer */}
                <div className="glass-soft mt-10 rounded-3xl p-6">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#c9a86a]/25 bg-[#c9a86a]/10 text-lg">
                      {profile.avatar ?? profile.displayName.charAt(0)}
                    </span>
                    <div className="flex flex-1 flex-col gap-3">
                      <input
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        placeholder="Headline"
                        className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 font-sans text-[13px] font-medium text-[#f4f1ea] outline-none transition placeholder:text-white/25 focus:border-[#c9a86a]/60"
                      />
                      <textarea
                        value={draftContent}
                        onChange={(e) => setDraftContent(e.target.value)}
                        rows={3}
                        placeholder={`Share with ${room.title}...`}
                        className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 font-sans text-[13px] leading-relaxed text-[#f4f1ea] outline-none transition placeholder:text-white/25 focus:border-[#c9a86a]/60"
                      />
                      <div className="flex justify-end">
                        <button
                          onClick={publish}
                          disabled={publishing}
                          className="flex items-center gap-2 rounded-xl px-5 py-2.5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-black transition hover:brightness-110 disabled:opacity-50"
                          style={{ background: "linear-gradient(90deg, #c9a86a, #e6cca0)" }}
                        >
                          {publishing ? <Spinner className="h-3.5 w-3.5 text-black" /> : <Send className="h-3.5 w-3.5" />}
                          Post
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Feed */}
                <div className="mt-8 flex flex-col gap-4">
                  {loading ? (
                    <div className="flex justify-center py-20">
                      <Spinner className="h-8 w-8" />
                    </div>
                  ) : posts.length === 0 ? (
                    <div className="rounded-3xl border border-dashed border-white/10 py-20 text-center">
                      <p className="font-sans text-[13px] text-white/40">No posts yet. Break the silence.</p>
                    </div>
                  ) : (
                    posts.map((post) => {
                      const liked = post.likedBy.includes(user.uid);
                      const commentsOpen = openComments === post.id;
                      const postComments = commentsOpen ? comments.filter((c) => c.postId === post.id) : [];
                      return (
                        <motion.article
                          key={post.id}
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6"
                        >
                          <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#c9a86a]/25 bg-[#c9a86a]/10 text-base">
                              {post.authorAvatar ?? post.authorName.charAt(0)}
                            </span>
                            <div>
                              <p className="font-sans text-[13px] font-medium text-[#f4f1ea]">{post.authorName}</p>
                              <p className="font-mono text-[9px] tracking-[0.2em] text-white/30">{timeAgo(post.createdAt)}</p>
                            </div>
                          </div>
                          <h3 className="mt-4 font-display text-lg font-light leading-snug text-[#f4f1ea]">{post.title}</h3>
                          <p className="mt-2 whitespace-pre-wrap font-sans text-[13px] font-light leading-relaxed text-white/55">
                            {post.content}
                          </p>
                          <div className="mt-5 flex items-center gap-2 border-t border-white/[0.06] pt-4">
                            <button
                              onClick={() => void toggleLike(post.id)}
                              className={cn(
                                "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest transition",
                                liked
                                  ? "border-[#c9a86a]/50 bg-[#c9a86a]/10 text-[#c9a86a]"
                                  : "border-white/10 text-white/40 hover:border-white/25"
                              )}
                            >
                              <Heart className={cn("h-3.5 w-3.5", liked && "fill-[#c9a86a]")} />
                              {post.likeCount}
                            </button>
                            <button
                              onClick={() => {
                                setOpenComments(commentsOpen ? null : post.id);
                                if (!commentsOpen) void loadComments(post.id);
                              }}
                              className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-white/40 transition hover:border-white/25"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              {post.commentCount}
                            </button>
                          </div>

                          <AnimatePresence>
                            {commentsOpen && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="overflow-hidden"
                              >
                                <div className="mt-4 flex flex-col gap-3">
                                  {postComments.map((c) => (
                                    <div key={c.id} className="flex items-start gap-3">
                                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-sm">
                                        {c.authorAvatar ?? c.authorName.charAt(0)}
                                      </span>
                                      <div className="flex-1 rounded-xl bg-white/[0.03] px-4 py-2.5">
                                        <div className="flex items-center gap-2">
                                          <span className="font-sans text-[12px] font-medium text-[#f4f1ea]">{c.authorName}</span>
                                          <span className="font-mono text-[8px] tracking-widest text-white/30">{timeAgo(c.createdAt)}</span>
                                        </div>
                                        <p className="mt-1 font-sans text-[12px] font-light leading-relaxed text-white/60">{c.content}</p>
                                      </div>
                                    </div>
                                  ))}
                                  <div className="flex items-center gap-2">
                                    <input
                                      value={commentDrafts[post.id] ?? ""}
                                      onChange={(e) => setCommentDrafts((d) => ({ ...d, [post.id]: e.target.value }))}
                                      onKeyDown={(e) => e.key === "Enter" && void submitComment(post.id)}
                                      placeholder="Add a comment..."
                                      className="h-10 flex-1 rounded-xl border border-white/10 bg-white/[0.03] px-4 font-sans text-[12px] text-[#f4f1ea] outline-none transition placeholder:text-white/25 focus:border-[#c9a86a]/60"
                                    />
                                    <button
                                      onClick={() => void submitComment(post.id)}
                                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#c9a86a]/30 text-[#c9a86a] transition hover:bg-[#c9a86a]/10"
                                      aria-label="Send comment"
                                    >
                                      <Send className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </motion.article>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
