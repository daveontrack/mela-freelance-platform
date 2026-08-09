"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/providers/auth-provider";
import * as freelancingService from "@/services/freelancing";
import * as messagingService from "@/services/messaging";
import * as communitiesService from "@/services/communities";
import * as usersService from "@/services/users";
import type {
  Community,
  CommunityComment,
  CommunityPost,
  Conversation,
  FeedEvent,
  FreelancerProfile,
  Gig,
  GigStatus,
  HubKey,
  Invoice,
  Message,
} from "@/types";

/* ------------------------------------------------------------------ */
/* Freelancing                                                         */
/* ------------------------------------------------------------------ */

export interface FreelancingData {
  loading: boolean;
  gigs: Gig[];
  myGigs: Gig[];
  freelancers: FreelancerProfile[];
  feed: FeedEvent[];
  invoices: Invoice[];
  freelancerProfile: FreelancerProfile | null;
  usernames: string[];
  refresh: () => Promise<void>;
  createGig: (data: Omit<Gig, "id" | "ownerUid" | "ownerUsername" | "ownerDisplayName" | "ownerAvatar" | "createdAt" | "updatedAt">) => Promise<Gig>;
  updateGigStatus: (gigId: string, status: GigStatus) => Promise<void>;
  updateGig: (gigId: string, patch: Partial<Omit<Gig, "id" | "ownerUid" | "createdAt" | "updatedAt">>) => Promise<Gig>;
  deleteGig: (gigId: string) => Promise<void>;
  upsertFreelancerProfile: (patch: Partial<FreelancerProfile>) => Promise<void>;
  saveInvoice: (invoice: Omit<Invoice, "id" | "uid" | "createdAt">) => Promise<Invoice>;
  deleteInvoice: (invoiceId: string) => Promise<void>;
}

export function useFreelancing(): FreelancingData {
  const { user } = useAuth();
  const uid = user?.uid;
  const [loading, setLoading] = useState(true);
  const [gigs, setGigs] = useState<Gig[]>([]);
  const [myGigs, setMyGigs] = useState<Gig[]>([]);
  const [freelancers, setFreelancers] = useState<FreelancerProfile[]>([]);
  const [feed, setFeed] = useState<FeedEvent[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [freelancerProfile, setFreelancerProfile] = useState<FreelancerProfile | null>(null);
  const [usernames, setUsernames] = useState<string[]>([]);

  const refresh = useCallback(async () => {
    const [g, mg, fp, f, iv, users] = await Promise.all([
      freelancingService.listGigs(true),
      uid ? freelancingService.listMyGigs(uid) : Promise.resolve([]),
      freelancingService.listFreelancerProfiles(),
      freelancingService.listHubFeed(),
      uid ? freelancingService.listInvoices(uid) : Promise.resolve<Invoice[]>([]),
      usersService.listUsers(),
    ]);
    setGigs(g);
    setMyGigs(mg);
    setFreelancers(fp);
    setFeed(f);
    setInvoices(iv);
    setUsernames(users.map((u) => u.username).filter(Boolean));
    if (uid) setFreelancerProfile(await freelancingService.getFreelancerProfile(uid));
    setLoading(false);
  }, [uid]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const createGig = useCallback<FreelancingData["createGig"]>(
    async (data) => {
      if (!uid) throw new Error("Not signed in");
      const profile = await usersService.getProfile(uid);
      const gig = await freelancingService.createGig(uid, {
        ...data,
        ownerUsername: profile?.username ?? "user",
        ownerDisplayName: profile?.displayName ?? "MELA Builder",
        ownerAvatar: profile?.avatar ?? null,
        status: "active",
      });
      await refresh();
      return gig;
    },
    [uid, refresh]
  );

  const updateGigStatus = useCallback(
    async (gigId: string, status: GigStatus) => {
      await freelancingService.updateGigStatus(gigId, status);
      await refresh();
    },
    [refresh]
  );

  const updateGig = useCallback<FreelancingData["updateGig"]>(
    async (gigId, patch) => {
      if (!uid) throw new Error("Not signed in");
      const gig = await freelancingService.updateGig(gigId, uid, patch);
      await refresh();
      return gig;
    },
    [uid, refresh]
  );

  const deleteGig = useCallback<FreelancingData["deleteGig"]>(
    async (gigId) => {
      if (!uid) throw new Error("Not signed in");
      await freelancingService.deleteGig(gigId, uid);
      await refresh();
    },
    [uid, refresh]
  );

  const upsertFreelancerProfile = useCallback(
    async (patch: Partial<FreelancerProfile>) => {
      if (!uid) throw new Error("Not signed in");
      await freelancingService.upsertFreelancerProfile(uid, patch);
      await refresh();
    },
    [uid, refresh]
  );

  const saveInvoice = useCallback<FreelancingData["saveInvoice"]>(
    async (invoice) => {
      if (!uid) throw new Error("Not signed in");
      const saved = await freelancingService.saveInvoice(uid, invoice);
      await refresh();
      return saved;
    },
    [uid, refresh]
  );

  const deleteInvoice = useCallback(
    async (invoiceId: string) => {
      if (!uid) throw new Error("Not signed in");
      await freelancingService.deleteInvoice(uid, invoiceId);
      await refresh();
    },
    [uid, refresh]
  );

  return useMemo(
    () => ({
      loading,
      gigs,
      myGigs,
      freelancers,
      feed,
      invoices,
      freelancerProfile,
      usernames,
      refresh,
      createGig,
      updateGigStatus,
      updateGig,
      deleteGig,
      upsertFreelancerProfile,
      saveInvoice,
      deleteInvoice,
    }),
    [loading, gigs, myGigs, freelancers, feed, invoices, freelancerProfile, usernames, refresh, createGig, updateGigStatus, updateGig, deleteGig, upsertFreelancerProfile, saveInvoice, deleteInvoice]
  );
}

/* ------------------------------------------------------------------ */
/* Messaging                                                           */
/* ------------------------------------------------------------------ */

export interface MessagingData {
  loading: boolean;
  conversations: (Conversation & { unread: number })[];
  activeId: string | null;
  messages: Message[];
  refresh: () => Promise<void>;
  openConversationWith: (otherUid: string) => Promise<string>;
  selectConversation: (conversationId: string) => Promise<void>;
  clearActive: () => void;
  send: (content: string) => Promise<void>;
}

export function useMessaging(): MessagingData {
  const { user } = useAuth();
  const uid = user?.uid;
  const [loading, setLoading] = useState(true);
  const [conversations, setConversations] = useState<(Conversation & { unread: number })[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const activeIdRef = useRef<string | null>(null);
  activeIdRef.current = activeId;

  const refresh = useCallback(async () => {
    if (!uid) {
      setConversations([]);
      setLoading(false);
      return;
    }
    const list = await messagingService.listConversations(uid);
    const enriched = await Promise.all(
      list.map(async (conv) => {
        let unread = 0;
        try {
          const msgs = await messagingService.getMessages(conv.id);
          unread = msgs.filter((msg) => msg.sender_id !== uid && !msg.read_at).length;
        } catch {
          unread = 0;
        }
        return { ...conv, unread };
      })
    );
    setConversations(enriched);
    setLoading(false);
  }, [uid]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const openConversationWith = useCallback(
    async (otherUid: string) => {
      if (!uid) throw new Error("Not signed in");
      const conv = await messagingService.getOrCreateConversation(uid, otherUid);
      await refresh();
      await selectConversationRef.current(conv.id);
      return conv.id;
    },
    [uid, refresh]
  );

  const selectConversation = useCallback(async (conversationId: string) => {
    setActiveId(conversationId);
    const msgs = await messagingService.getMessages(conversationId);
    setMessages(msgs);
    if (uid) await messagingService.markConversationRead(conversationId, uid);
    await refresh();
  }, [uid, refresh]);
  const selectConversationRef = useRef(selectConversation);
  selectConversationRef.current = selectConversation;

  // Live subscription to the active conversation.
  useEffect(() => {
    if (!activeId) return;
    const unsub = messagingService.onMessages(activeId, async (msgs) => {
      setMessages(msgs);
      if (uid) {
        void messagingService.markConversationRead(activeId, uid);
        void refresh();
      }
    });
    return unsub;
  }, [activeId, uid, refresh]);

  const send = useCallback(
    async (content: string) => {
      if (!uid || !activeIdRef.current) throw new Error("No active conversation");
      const conv = conversations.find((c) => c.id === activeIdRef.current);
      const other = conv?.otherUserId ?? "";
      await messagingService.sendMessage(activeIdRef.current, uid, content, other ? [other] : []);
      await refresh();
    },
    [uid, conversations, refresh]
  );

  const clearActive = useCallback(() => {
    setActiveId(null);
    setMessages([]);
  }, []);

  return useMemo(
    () => ({ loading, conversations, activeId, messages, refresh, openConversationWith, selectConversation, clearActive, send }),
    [loading, conversations, activeId, messages, refresh, openConversationWith, selectConversation, clearActive, send]
  );
}

/* ------------------------------------------------------------------ */
/* Communities                                                         */
/* ------------------------------------------------------------------ */

export interface CommunitiesData {
  loading: boolean;
  rooms: Community[];
  joined: HubKey[];
  refresh: () => Promise<void>;
  toggleJoin: (slug: string) => Promise<void>;
}

export function useCommunities(): CommunitiesData {
  const { user } = useAuth();
  const uid = user?.uid;
  const [loading, setLoading] = useState(true);
  const [rooms, setRooms] = useState<Community[]>([]);
  const [joined, setJoined] = useState<HubKey[]>([]);

  const refresh = useCallback(async () => {
    const [r, w] = await Promise.all([
      communitiesService.listCommunities(),
      uid ? usersService.getWaitlists(uid) : Promise.resolve<HubKey[]>([]),
    ]);
    setRooms(r);
    setJoined(w);
    setLoading(false);
  }, [uid]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const toggleJoin = useCallback(
    async (slug: string) => {
      if (!uid) throw new Error("Not signed in");
      const hub = slug as HubKey;
      if (joined.includes(hub)) await usersService.leaveWaitlist(uid, hub);
      else await usersService.joinWaitlist(uid, hub);
      await refresh();
    },
    [uid, joined, refresh]
  );

  return useMemo(
    () => ({ loading, rooms, joined, refresh, toggleJoin }),
    [loading, rooms, joined, refresh, toggleJoin]
  );
}

/* ------------------------------------------------------------------ */
/* Community room posts                                                */
/* ------------------------------------------------------------------ */

export interface RoomFeed {
  loading: boolean;
  posts: CommunityPost[];
  comments: CommunityComment[];
  selectRoom: (slug: string) => Promise<void>;
  refreshPosts: () => Promise<void>;
  createPost: (data: { title: string; content: string }) => Promise<void>;
  toggleLike: (postId: string) => Promise<void>;
  loadComments: (postId: string) => Promise<void>;
  addComment: (postId: string, content: string) => Promise<void>;
}

export function useRoomFeed(): RoomFeed {
  const { user, profile } = useAuth();
  const uid = user?.uid;
  const [loading, setLoading] = useState(false);
  const [roomSlug, setRoomSlug] = useState<string | null>(null);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [comments, setComments] = useState<CommunityComment[]>([]);

  const refreshPosts = useCallback(async () => {
    if (!roomSlug) return;
    setLoading(true);
    setPosts(await communitiesService.listPosts(roomSlug));
    setLoading(false);
  }, [roomSlug]);

  const selectRoom = useCallback(
    async (slug: string) => {
      setRoomSlug(slug);
      setLoading(true);
      setPosts(await communitiesService.listPosts(slug));
      setLoading(false);
    },
    []
  );

  useEffect(() => {
    if (roomSlug) void refreshPosts();
  }, [roomSlug, refreshPosts]);

  const createPost = useCallback(
    async (data: { title: string; content: string }) => {
      if (!uid || !roomSlug) throw new Error("Not in a room");
      await communitiesService.createPost(uid, roomSlug, {
        title: data.title,
        content: data.content,
        authorName: profile?.displayName ?? user?.displayName ?? "Builder",
        authorAvatar: profile?.avatar ?? null,
      });
      await refreshPosts();
    },
    [uid, roomSlug, profile, user, refreshPosts]
  );

  const toggleLike = useCallback(
    async (postId: string) => {
      if (!uid) return;
      await communitiesService.togglePostLike(postId, uid);
      await refreshPosts();
    },
    [uid, refreshPosts]
  );

  const loadComments = useCallback(async (postId: string) => {
    setComments(await communitiesService.listComments(postId));
  }, []);

  const addComment = useCallback(
    async (postId: string, content: string) => {
      if (!uid || !roomSlug) throw new Error("Not in a room");
      await communitiesService.addComment(postId, uid, {
        content,
        authorName: profile?.displayName ?? user?.displayName ?? "Builder",
        authorAvatar: profile?.avatar ?? null,
      });
      await loadComments(postId);
      await refreshPosts();
    },
    [uid, roomSlug, profile, user, loadComments, refreshPosts]
  );

  return useMemo(
    () => ({ loading, posts, comments, selectRoom, refreshPosts, createPost, toggleLike, loadComments, addComment }),
    [loading, posts, comments, selectRoom, refreshPosts, createPost, toggleLike, loadComments, addComment]
  );
}
