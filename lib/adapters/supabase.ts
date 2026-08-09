import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  AuthUser,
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
  InvoiceInput,
  Message,
  Profile,
} from "@/types";
import type { AdminStats, DataAdapter } from "./types";

/**
 * SupabaseAdapter — the production data adapter.
 * Requires NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY.
 * Server-only operations (avatar upload, admin deletes) are routed through
 * Next.js API routes that use the service role key, never the client.
 */
export class SupabaseAdapter implements DataAdapter {
  readonly mode = "supabase" as const;

  private client: SupabaseClient;

  constructor(url: string, anonKey: string) {
    this.client = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }

  /**
   * When Clerk is the auth provider the browser Supabase client has no JWT, so
   * every RLS-scoped write (and participant-scoped read) must go through the
   * Next.js API routes, which authenticate from the Clerk session cookie and
   * act with the service role. All other operations hit Supabase directly.
   */
  private get clerkMode(): boolean {
    return Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
  }

  private async route(path: string, init?: RequestInit): Promise<Response> {
    return fetch(path, {
      ...init,
      credentials: "include",
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
  }

  private async routeJson<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await this.route(path, init);
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error ?? `Request failed (${res.status})`);
    }
    return (await res.json()) as T;
  }

  /* ---------- auth ---------- */
  async signInWithGoogle(): Promise<AuthUser> {
    const { error } = await this.client.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${typeof window !== "undefined" ? window.location.origin : ""}/auth/callback`,
      },
    });
    if (error) throw error;
    const session = await this.client.auth.getSession();
    const u = session.data.session?.user;
    const user = this.mapAuthUser(u ?? null);
    if (!user) throw new Error("Google sign-in did not return a user.");
    return user;
  }

  async signOut(): Promise<void> {
    await this.client.auth.signOut();
  }

  async getSession(): Promise<AuthUser | null> {
    const { data } = await this.client.auth.getSession();
    return this.mapAuthUser(data.session?.user ?? null);
  }

  onAuthChange(callback: (user: AuthUser | null) => void): () => void {
    const { data } = this.client.auth.onAuthStateChange((_event, session) => {
      callback(this.mapAuthUser(session?.user ?? null));
    });
    return () => data.subscription.unsubscribe();
  }

  private mapAuthUser(u: {
    id: string;
    email?: string | null;
    user_metadata?: Record<string, unknown>;
  } | null): AuthUser | null {
    if (!u) return null;
    return {
      uid: u.id,
      email: u.email ?? null,
      displayName: (u.user_metadata?.full_name as string) ?? u.email ?? "OG Builder",
      avatarUrl: (u.user_metadata?.avatar_url as string) ?? null,
      photoURL: (u.user_metadata?.avatar_url as string) ?? null,
    };
  }

  private row<T>(r: Record<string, unknown> | null, map: (r: Record<string, unknown>) => T): T | null {
    return r ? map(r) : null;
  }

  private mapProfile(r: Record<string, unknown>): Profile {
    return {
      uid: String(r.uid),
      username: String(r.username ?? ""),
      displayName: String(r.display_name ?? r.username ?? ""),
      email: String(r.email ?? ""),
      avatar: r.avatar ? String(r.avatar) : null,
      phone: String(r.phone ?? ""),
      bio: String(r.bio ?? ""),
      score: Number(r.score ?? 0),
      hubs: (((r.hubs as string[]) ?? []) as HubKey[]),
      followers: (r.followers as string[] | undefined) ?? [],
      following: (r.following as string[] | undefined) ?? [],
      followerCount: Number(r.follower_count ?? 0),
      followingCount: Number(r.following_count ?? 0),
      createdAt: String(r.created_at ?? new Date().toISOString()),
    };
  }

  /* ---------- profiles ---------- */
  async getProfile(uid: string): Promise<Profile | null> {
    const { data } = await this.client
      .from("profiles")
      .select("*")
      .eq("uid", uid)
      .maybeSingle();
    return this.row<Profile>(data as Record<string, unknown> | null, (r) => this.mapProfile(r));
  }

  async getProfileByUsername(username: string): Promise<Profile | null> {
    const { data } = await this.client
      .from("profiles")
      .select("*")
      .ilike("username", username)
      .maybeSingle();
    return this.row<Profile>(data as Record<string, unknown> | null, (r) => this.mapProfile(r));
  }

  async upsertProfile(uid: string, patch: Partial<Profile>): Promise<Profile> {
    if (this.clerkMode) {
      return await this.routeJson<Profile>("/api/profile", {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
    }
    const existing = await this.getProfile(uid);
    const payload: Record<string, unknown> = {
      uid,
      username: patch.username ?? existing?.username ?? "",
      display_name: patch.displayName ?? existing?.displayName ?? "",
      email: patch.email ?? existing?.email ?? "",
      avatar: patch.avatar ?? existing?.avatar ?? null,
      phone: patch.phone ?? existing?.phone ?? "",
      bio: patch.bio ?? existing?.bio ?? "",
      hubs: patch.hubs ?? existing?.hubs ?? [],
      followers: patch.followers ?? existing?.followers ?? [],
      following: patch.following ?? existing?.following ?? [],
    };
    const { data, error } = await this.client
      .from("profiles")
      .upsert(payload)
      .eq("uid", uid)
      .select("*")
      .single();
    if (error) throw error;
    return this.mapProfile(data as Record<string, unknown>);
  }

  async listUsers(): Promise<Profile[]> {
    const { data } = await this.client
      .from("profiles")
      .select("*")
      .neq("username", "")
      .order("created_at", { ascending: true });
    return ((data ?? []) as Record<string, unknown>[]).map((r) => this.mapProfile(r));
  }

  async isUsernameAvailable(uid: string, username: string): Promise<boolean> {
    const { data } = await this.client
      .from("profiles")
      .select("uid")
      .ilike("username", username.trim().toLowerCase())
      .neq("uid", uid)
      .maybeSingle();
    return !data;
  }

  async deleteUser(uid: string): Promise<void> {
    const { data } = await this.client.auth.getSession();
    const token = data.session?.access_token;
    const res = await fetch(`/api/admin/delete-user?uid=${encodeURIComponent(uid)}`, {
      method: "DELETE",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (!res.ok) throw new Error("Failed to delete user");
  }

  /* ---------- follows ---------- */
  async follow(followerId: string, followingId: string): Promise<void> {
    if (followerId === followingId) return;
    if (this.clerkMode) {
      await this.route("/api/follows", {
        method: "POST",
        body: JSON.stringify({ followingId }),
      });
      return;
    }
    await this.client.from("follows").upsert(
      { follower_id: followerId, following_id: followingId },
      { onConflict: "follower_id,following_id" }
    );
    await this.recount(followerId, "following");
    await this.recount(followingId, "followers");
  }
  async unfollow(followerId: string, followingId: string): Promise<void> {
    if (this.clerkMode) {
      await this.route("/api/follows", {
        method: "DELETE",
        body: JSON.stringify({ followingId }),
      });
      return;
    }
    await this.client
      .from("follows")
      .delete()
      .eq("follower_id", followerId)
      .eq("following_id", followingId);
    await this.recount(followerId, "following");
    await this.recount(followingId, "followers");
  }
  private async recount(uid: string, kind: "followers" | "following") {
    const col = kind === "followers" ? "following_id" : "follower_id";
    const { count } = await this.client.from("follows").select("id", { count: "exact", head: true }).eq(col, uid);
    await this.client.from("profiles").update({ [kind === "followers" ? "follower_count" : "following_count"]: count ?? 0 }).eq("uid", uid);
  }
  private async idsFor(uid: string, kind: "followers" | "following"): Promise<string[]> {
    const col = kind === "followers" ? "follower_id" : "following_id";
    const { data } = await this.client.from("follows").select(col).eq(kind === "followers" ? "following_id" : "follower_id", uid);
    return ((data ?? []) as Record<string, unknown>[]).map((r) => String(r[col]));
  }
  async listFollowers(uid: string): Promise<Profile[]> {
    const ids = await this.idsFor(uid, "followers");
    return this.profilesFor(ids);
  }
  async listFollowing(uid: string): Promise<Profile[]> {
    const ids = await this.idsFor(uid, "following");
    return this.profilesFor(ids);
  }
  private async profilesFor(ids: string[]): Promise<Profile[]> {
    if (!ids.length) return [];
    const { data } = await this.client.from("profiles").select("*").in("uid", ids);
    return ((data ?? []) as Record<string, unknown>[]).map((r) => this.mapProfile(r));
  }

  /* ---------- waitlists ---------- */
  private mapWaitlist = async () => {};
  async joinWaitlist(userId: string, hub: HubKey): Promise<void> {
    if (this.clerkMode) {
      await this.route("/api/waitlists", {
        method: "POST",
        body: JSON.stringify({ hub }),
      });
      return;
    }
    await this.client.from("waitlists").upsert(
      { user_id: userId, hub, status: "joined", created_at: new Date().toISOString() },
      { onConflict: "user_id,hub" }
    );
    await this.client.rpc("join_hub", { target_uid: userId, target_hub: hub });
  }
  async leaveWaitlist(userId: string, hub: HubKey): Promise<void> {
    if (this.clerkMode) {
      await this.route("/api/waitlists", {
        method: "DELETE",
        body: JSON.stringify({ hub }),
      });
      return;
    }
    await this.client
      .from("waitlists")
      .update({ status: "left" })
      .eq("user_id", userId)
      .eq("hub", hub);
    await this.client.rpc("leave_hub", { target_uid: userId, target_hub: hub });
  }
  async getWaitlists(userId: string): Promise<HubKey[]> {
    const { data } = await this.client
      .from("waitlists")
      .select("hub")
      .eq("user_id", userId)
      .eq("status", "joined");
    return ((data ?? []) as Record<string, unknown>[]).map((r) => String(r.hub) as HubKey);
  }
  async getWaitlistCounts(): Promise<Record<HubKey, number>> {
    const { data } = await this.client
      .from("waitlists")
      .select("hub")
      .eq("status", "joined");
    const counts: Record<HubKey, number> = { dropshipping: 0, freelancing: 0, trading: 0 };
    for (const r of (data ?? []) as Record<string, unknown>[]) {
      const h = String(r.hub) as HubKey;
      counts[h] = (counts[h] ?? 0) + 1;
    }
    return counts;
  }

  /* ---------- messaging ---------- */
  private mapMessage(r: Record<string, unknown>): Message {
    return {
      id: String(r.id),
      conversation_id: String(r.conversation_id),
      sender_id: String(r.sender_id),
      content: String(r.content),
      createdAt: String(r.created_at ?? new Date().toISOString()),
      read_at: r.read_at ? String(r.read_at) : null,
    };
  }
  async getOrCreateConversation(a: string, b: string): Promise<Conversation> {
    if (a === b) throw new Error("Cannot message yourself.");
    if (this.clerkMode) {
      const res = await this.routeJson<{ id: string }>("/api/messages", {
        method: "POST",
        body: JSON.stringify({ otherUserId: b }),
      });
      return { id: res.id, participants: [a, b], otherUserId: b };
    }
    const { data } = await this.client
      .from("conversations")
      .select("*")
      .contains("participants", [a, b])
      .maybeSingle();
    if (data) {
      return {
        id: String((data as Record<string, unknown>).id),
        participants: (data as Record<string, unknown>).participants as string[],
        otherUserId: b,
      };
    }
    const { data: created, error } = await this.client
      .from("conversations")
      .insert({ participants: [a, b] })
      .select("*")
      .single();
    if (error) throw error;
    return {
      id: String((created as Record<string, unknown>).id),
      participants: (created as Record<string, unknown>).participants as string[],
      otherUserId: b,
    };
  }
  async listConversations(uid: string): Promise<Conversation[]> {
    if (this.clerkMode) {
      return await this.routeJson<Conversation[]>("/api/messages");
    }
    const { data } = await this.client
      .from("conversations")
      .select("*")
      .contains("participants", [uid])
      .order("last_message_at", { ascending: false });
    return ((data ?? []) as Record<string, unknown>[]).map((r) => ({
      id: String(r.id),
      participants: r.participants as string[],
      lastMessage: r.last_message ? String(r.last_message) : undefined,
      lastMessageAt: r.last_message_at ? String(r.last_message_at) : undefined,
      lastSenderId: r.last_sender_id ? String(r.last_sender_id) : undefined,
      otherUserId: ((r.participants as string[]) ?? []).find((p) => p !== uid),
    }));
  }
  async getMessages(conversationId: string): Promise<Message[]> {
    if (this.clerkMode) {
      return await this.routeJson<Message[]>(`/api/messages/${conversationId}`);
    }
    const { data } = await this.client
      .from("messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });
    return ((data ?? []) as Record<string, unknown>[]).map((r) => this.mapMessage(r));
  }
  async sendMessage(
    conversationId: string,
    senderId: string,
    content: string,
    recipients: string[]
  ): Promise<void> {
    if (this.clerkMode) {
      await this.route(`/api/messages/${conversationId}`, {
        method: "POST",
        body: JSON.stringify({ content }),
      });
      return;
    }
    await this.client
      .from("messages")
      .insert({ conversation_id: conversationId, sender_id: senderId, content, recipients });
    await this.client
      .from("conversations")
      .update({ last_message: content, last_message_at: new Date().toISOString(), last_sender_id: senderId })
      .eq("id", conversationId);
  }
  onMessages(conversationId: string, callback: (messages: Message[]) => void): () => void {
    if (this.clerkMode) {
      // Supabase Realtime only authorizes clients holding a Supabase JWT. Clerk
      // sessions have no such token, and an anon token fails the participant-
      // scoped RLS on `messages`, so no events would ever be delivered. In Clerk
      // mode we instead poll the authenticated API route — the same server-side
      // participant check runs on every fetch.
      let last = "";
      const poll = async () => {
        try {
          const msgs = await this.getMessages(conversationId);
          const key = JSON.stringify(msgs);
          if (key !== last) {
            last = key;
            callback(msgs);
          }
        } catch {
          // transient fetch errors are retried on the next tick
        }
      };
      void poll();
      const iv = window.setInterval(poll, 2500);
      return () => window.clearInterval(iv);
    }
    const channel = this.client
      .channel(`messages:${conversationId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
        () => {
          void this.getMessages(conversationId).then(callback);
        }
      )
      .subscribe();
    return () => {
      void this.client.removeChannel(channel);
    };
  }
  async markConversationRead(conversationId: string, uid: string): Promise<void> {
    if (this.clerkMode) {
      await this.route(`/api/messages/${conversationId}`, { method: "PATCH" });
      return;
    }
    await this.client
      .from("messages")
      .update({ read_at: new Date().toISOString() })
      .eq("conversation_id", conversationId)
      .neq("sender_id", uid)
      .is("read_at", null);
  }

  /* ---------- freelancing ---------- */
  private mapFreelancer(r: Record<string, unknown>): FreelancerProfile {
    return {
      uid: String(r.uid),
      username: String(r.username ?? ""),
      displayName: String(r.display_name ?? ""),
      avatar: r.avatar ? String(r.avatar) : null,
      headline: String(r.headline ?? ""),
      skills: (r.skills as string[]) ?? [],
      hourlyRate: Number(r.hourly_rate ?? 0),
      currency: (r.currency as FreelancerProfile["currency"]) ?? "ETB",
      availability: (r.availability as FreelancerProfile["availability"]) ?? "available",
      portfolioLinks: (r.portfolio_links as string[]) ?? [],
      categories: (r.categories as string[]) ?? [],
      onboardingComplete: Boolean(r.onboarding_complete),
      gigCount: Number(r.gig_count ?? 0),
      createdAt: String(r.created_at ?? new Date().toISOString()),
      updatedAt: String(r.updated_at ?? new Date().toISOString()),
    };
  }
  async getFreelancerProfile(uid: string): Promise<FreelancerProfile | null> {
    const { data } = await this.client.from("freelancer_profiles").select("*").eq("uid", uid).maybeSingle();
    return this.row<FreelancerProfile>(data as Record<string, unknown> | null, (r) => this.mapFreelancer(r));
  }
  async upsertFreelancerProfile(uid: string, data: Partial<FreelancerProfile>): Promise<void> {
    if (this.clerkMode) {
      await this.route("/api/profile/freelancer", {
        method: "PATCH",
        body: JSON.stringify(data),
      });
      return;
    }
    const existing = await this.getFreelancerProfile(uid);
    const payload: Record<string, unknown> = {
      uid,
      username: data.username ?? existing?.username ?? "",
      display_name: data.displayName ?? existing?.displayName ?? "",
      avatar: data.avatar ?? existing?.avatar ?? null,
      headline: data.headline ?? existing?.headline ?? "",
      skills: data.skills ?? existing?.skills ?? [],
      hourly_rate: data.hourlyRate ?? existing?.hourlyRate ?? 0,
      currency: data.currency ?? existing?.currency ?? "ETB",
      availability: data.availability ?? existing?.availability ?? "available",
      portfolio_links: data.portfolioLinks ?? existing?.portfolioLinks ?? [],
      categories: data.categories ?? existing?.categories ?? [],
      onboarding_complete: data.onboardingComplete ?? existing?.onboardingComplete ?? false,
      gig_count: data.gigCount ?? existing?.gigCount ?? 0,
      updated_at: new Date().toISOString(),
    };
    const { error } = await this.client.from("freelancer_profiles").upsert(payload);
    if (error) throw error;
    // Recompute gig_count from the actual gig rows so a profile created after
    // the first gig (wizard order) still reports the correct count.
    await this.syncGigCount(uid);
  }
  async listFreelancerProfiles(): Promise<FreelancerProfile[]> {
    const { data } = await this.client
      .from("freelancer_profiles")
      .select("*")
      .eq("onboarding_complete", true)
      .order("created_at", { ascending: false })
      .limit(50);
    return ((data ?? []) as Record<string, unknown>[]).map((r) => this.mapFreelancer(r));
  }
  private mapGig(r: Record<string, unknown>): Gig {
    return {
      id: String(r.id),
      ownerUid: String(r.owner_uid),
      ownerUsername: String(r.owner_username),
      ownerDisplayName: String(r.owner_display_name),
      ownerAvatar: r.owner_avatar ? String(r.owner_avatar) : null,
      title: String(r.title),
      description: String(r.description ?? ""),
      category: String(r.category ?? ""),
      skills: (r.skills as string[]) ?? [],
      priceType: (r.price_type as Gig["priceType"]) ?? "fixed",
      price: Number(r.price ?? 0),
      currency: (r.currency as Gig["currency"]) ?? "ETB",
      deliveryDays: r.delivery_days != null ? Number(r.delivery_days) : null,
      status: (r.status as GigStatus) ?? "active",
      createdAt: String(r.created_at ?? new Date().toISOString()),
      updatedAt: String(r.updated_at ?? new Date().toISOString()),
    };
  }
  async listGigs(activeOnly = true): Promise<Gig[]> {
    let q = this.client.from("gigs").select("*");
    if (activeOnly) q = q.eq("status", "active");
    const { data } = await q.order("created_at", { ascending: false }).limit(50);
    return ((data ?? []) as Record<string, unknown>[]).map((r) => this.mapGig(r));
  }
  async listMyGigs(uid: string): Promise<Gig[]> {
    const { data } = await this.client
      .from("gigs")
      .select("*")
      .eq("owner_uid", uid)
      .order("created_at", { ascending: false });
    return ((data ?? []) as Record<string, unknown>[]).map((r) => this.mapGig(r));
  }
  async createGig(uid: string, data: Omit<Gig, "id" | "ownerUid" | "createdAt" | "updatedAt">): Promise<Gig> {
    if (this.clerkMode) {
      return await this.routeJson<Gig>("/api/gigs", {
        method: "POST",
        body: JSON.stringify(data),
      });
    }
    const { data: created, error } = await this.client
      .from("gigs")
      .insert({
        owner_uid: uid,
        owner_username: data.ownerUsername,
        owner_display_name: data.ownerDisplayName,
        owner_avatar: data.ownerAvatar,
        title: data.title,
        description: data.description,
        category: data.category,
        skills: data.skills,
        price_type: data.priceType,
        price: data.price,
        currency: data.currency,
        delivery_days: data.deliveryDays,
        status: "active",
      })
      .select("*")
      .single();
    if (error) throw error;
    await this.syncGigCount(uid);
    await this.addFeedEvent({
      hub: "freelancing",
      type: "gig_posted",
      actorUid: uid,
      actorUsername: data.ownerUsername,
      actorAvatar: data.ownerAvatar,
      payload: { gigId: String((created as Record<string, unknown>).id), gigTitle: data.title },
    });
    return this.mapGig(created as Record<string, unknown>);
  }
  async updateGigStatus(gigId: string, status: GigStatus): Promise<void> {
    if (this.clerkMode) {
      await this.route(`/api/gigs/${gigId}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      return;
    }
    await this.client.from("gigs").update({ status, updated_at: new Date().toISOString() }).eq("id", gigId);
  }
  async updateGig(
    gigId: string,
    ownerUid: string,
    patch: Partial<Omit<Gig, "id" | "ownerUid" | "createdAt" | "updatedAt">>
  ): Promise<Gig> {
    if (this.clerkMode) {
      return await this.routeJson<Gig>(`/api/gigs/${gigId}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
    }
    const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (patch.title !== undefined) payload.title = patch.title;
    if (patch.description !== undefined) payload.description = patch.description;
    if (patch.category !== undefined) payload.category = patch.category;
    if (patch.skills !== undefined) payload.skills = patch.skills;
    if (patch.priceType !== undefined) payload.price_type = patch.priceType;
    if (patch.price !== undefined) payload.price = patch.price;
    if (patch.currency !== undefined) payload.currency = patch.currency;
    if (patch.deliveryDays !== undefined) payload.delivery_days = patch.deliveryDays;
    if (patch.status !== undefined) payload.status = patch.status;
    const { data, error } = await this.client
      .from("gigs")
      .update(payload)
      .eq("id", gigId)
      .eq("owner_uid", ownerUid)
      .select("*")
      .single();
    if (error) throw error;
    return this.mapGig(data as Record<string, unknown>);
  }
  async deleteGig(gigId: string, ownerUid: string): Promise<void> {
    if (this.clerkMode) {
      await this.route(`/api/gigs/${gigId}`, { method: "DELETE" });
      return;
    }
    const { error } = await this.client
      .from("gigs")
      .delete()
      .eq("id", gigId)
      .eq("owner_uid", ownerUid);
    if (error) throw error;
    await this.syncGigCount(ownerUid);
  }

  /**
   * Recompute a freelancer's gig_count from the actual gig rows so the
   * directory stat can never drift (covers create/delete and every status
   * change) and can never go negative.
   */
  private async syncGigCount(uid: string) {
    const { count } = await this.client
      .from("gigs")
      .select("id", { count: "exact", head: true })
      .eq("owner_uid", uid);
    await this.client
      .from("freelancer_profiles")
      .update({ gig_count: count ?? 0, updated_at: new Date().toISOString() })
      .eq("uid", uid);
  }
  private mapFeed(r: Record<string, unknown>): FeedEvent {
    return {
      id: String(r.id),
      hub: (r.hub as HubKey) ?? "freelancing",
      type: (r.type as FeedEvent["type"]) ?? "member_joined",
      actorUid: String(r.actor_uid),
      actorUsername: String(r.actor_username),
      actorAvatar: r.actor_avatar ? String(r.actor_avatar) : null,
      payload: (r.payload as FeedEvent["payload"]) ?? {},
      createdAt: String(r.created_at ?? new Date().toISOString()),
    };
  }
  async listHubFeed(): Promise<FeedEvent[]> {
    const { data } = await this.client.from("hub_feed").select("*").order("created_at", { ascending: false }).limit(40);
    return ((data ?? []) as Record<string, unknown>[]).map((r) => this.mapFeed(r));
  }
  async addFeedEvent(event: Omit<FeedEvent, "id" | "createdAt">): Promise<void> {
    if (this.clerkMode) {
      const { actorUid: _actorUid, ...rest } = event;
      await this.route("/api/feed", {
        method: "POST",
        body: JSON.stringify(rest),
      });
      return;
    }
    await this.client.from("hub_feed").insert({
      hub: event.hub,
      type: event.type,
      actor_uid: event.actorUid,
      actor_username: event.actorUsername,
      actor_avatar: event.actorAvatar,
      payload: event.payload,
    });
  }

  /* ---------- invoices ---------- */
  private mapInvoice(r: Record<string, unknown>): Invoice {
    return {
      id: String(r.id),
      uid: String(r.uid),
      number: String(r.number),
      clientName: String(r.client_name),
      clientEmail: String(r.client_email ?? ""),
      companyName: String(r.company_name ?? ""),
      companyEmail: String(r.company_email ?? ""),
      issueDate: String(r.issue_date),
      dueDate: String(r.due_date ?? ""),
      items: (r.items as Invoice["items"]) ?? [],
      taxRate: Number(r.tax_rate ?? 0),
      discount: Number(r.discount ?? 0),
      notes: String(r.notes ?? ""),
      paymentInstructions: String(r.payment_instructions ?? ""),
      currency: (r.currency as Invoice["currency"]) ?? "ETB",
      status: (r.status as Invoice["status"]) ?? "draft",
      createdAt: String(r.created_at ?? new Date().toISOString()),
    };
  }
  async listInvoices(uid: string): Promise<Invoice[]> {
    if (this.clerkMode) {
      return await this.routeJson<Invoice[]>("/api/invoices");
    }
    const { data } = await this.client.from("invoices").select("*").eq("uid", uid).order("created_at", { ascending: false });
    return ((data ?? []) as Record<string, unknown>[]).map((r) => this.mapInvoice(r));
  }
  async saveInvoice(uid: string, data: InvoiceInput): Promise<Invoice> {
    if (this.clerkMode) {
      return await this.routeJson<Invoice>("/api/invoices", {
        method: "POST",
        body: JSON.stringify(data),
      });
    }
    const payload: Record<string, unknown> = {
      uid,
      number: data.number,
      client_name: data.clientName,
      client_email: data.clientEmail,
      company_name: data.companyName,
      company_email: data.companyEmail,
      issue_date: data.issueDate,
      due_date: data.dueDate,
      items: data.items,
      tax_rate: data.taxRate,
      discount: data.discount,
      notes: data.notes,
      payment_instructions: data.paymentInstructions,
      currency: data.currency,
      status: data.status,
    };
    if (data.id) {
      const { data: updated, error } = await this.client.from("invoices").update(payload).eq("id", data.id).eq("uid", uid).select("*").single();
      if (error) throw error;
      return this.mapInvoice(updated as Record<string, unknown>);
    }
    const { data: created, error } = await this.client.from("invoices").insert(payload).select("*").single();
    if (error) throw error;
    return this.mapInvoice(created as Record<string, unknown>);
  }
  async deleteInvoice(uid: string, invoiceId: string): Promise<void> {
    if (this.clerkMode) {
      await this.route("/api/invoices", {
        method: "DELETE",
        body: JSON.stringify({ id: invoiceId }),
      });
      return;
    }
    await this.client.from("invoices").delete().eq("id", invoiceId).eq("uid", uid);
  }

  /* ---------- communities ---------- */
  private mapCommunity(r: Record<string, unknown>): Community {
    return {
      id: String(r.id),
      slug: String(r.slug),
      title: String(r.title),
      tagline: r.tagline ? String(r.tagline) : null,
      description: String(r.description ?? ""),
      icon: String(r.icon ?? "sparkles"),
      accent: String(r.accent ?? "ember"),
      member_count: Number(r.member_count ?? 0),
      order_index: Number(r.order_index ?? 99),
      enabled: Boolean(r.enabled),
      emoji: r.emoji ? String(r.emoji) : undefined,
      pillars: (r.pillars as Community["pillars"]) ?? undefined,
      members: r.members != null ? Number(r.members) : undefined,
    };
  }
  async listCommunities(): Promise<Community[]> {
    const { data } = await this.client.from("communities").select("*").order("order_index", { ascending: true });
    return ((data ?? []) as Record<string, unknown>[]).map((r) => this.mapCommunity(r));
  }
  async getCommunity(slug: string): Promise<Community | null> {
    const { data } = await this.client.from("communities").select("*").eq("slug", slug).maybeSingle();
    return this.row<Community>(data as Record<string, unknown> | null, (r) => this.mapCommunity(r));
  }
  async createCommunity(data: Omit<Community, "id">): Promise<void> {
    await this.client.from("communities").insert({
      slug: data.slug,
      title: data.title,
      tagline: data.tagline,
      description: data.description,
      icon: data.icon,
      accent: data.accent,
      member_count: data.member_count,
      order_index: data.order_index,
      enabled: data.enabled,
      emoji: data.emoji ?? null,
      pillars: data.pillars ?? [],
      members: data.members ?? data.member_count,
    });
  }
  async updateCommunity(id: string, patch: Partial<Community>): Promise<void> {
    await this.client.from("communities").update({
      slug: patch.slug,
      title: patch.title,
      tagline: patch.tagline,
      description: patch.description,
      icon: patch.icon,
      accent: patch.accent,
      member_count: patch.member_count,
      order_index: patch.order_index,
      enabled: patch.enabled,
      emoji: patch.emoji,
      pillars: patch.pillars,
      members: patch.members,
    }).eq("id", id);
  }
  async deleteCommunity(id: string): Promise<void> {
    await this.client.from("communities").delete().eq("id", id);
  }

  /* ---------- community posts ---------- */
  private mapPost(r: Record<string, unknown>): CommunityPost {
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
  private mapComment(r: Record<string, unknown>): CommunityComment {
    return {
      id: String(r.id),
      postId: String(r.post_id),
      uid: String(r.uid),
      authorName: String(r.author_name),
      authorAvatar: r.author_avatar ? String(r.author_avatar) : null,
      content: String(r.content),
      createdAt: String(r.created_at ?? new Date().toISOString()),
    };
  }
  async listPosts(roomSlug: string): Promise<CommunityPost[]> {
    const { data } = await this.client
      .from("community_posts")
      .select("*")
      .eq("room_slug", roomSlug)
      .order("created_at", { ascending: false })
      .limit(60);
    return ((data ?? []) as Record<string, unknown>[]).map((r) => this.mapPost(r));
  }
  async createPost(
    uid: string,
    roomSlug: string,
    data: { title: string; content: string; authorName: string; authorAvatar: string | null }
  ): Promise<CommunityPost> {
    if (this.clerkMode) {
      return await this.routeJson<CommunityPost>("/api/posts", {
        method: "POST",
        body: JSON.stringify({ roomSlug, ...data }),
      });
    }
    const { data: created, error } = await this.client
      .from("community_posts")
      .insert({
        room_slug: roomSlug,
        uid,
        author_name: data.authorName,
        author_avatar: data.authorAvatar,
        title: data.title,
        content: data.content,
        like_count: 0,
        liked_by: [],
        comment_count: 0,
      })
      .select("*")
      .single();
    if (error) throw error;
    return this.mapPost(created as Record<string, unknown>);
  }
  async togglePostLike(postId: string, uid: string): Promise<void> {
    if (this.clerkMode) {
      await this.route(`/api/posts/${postId}/like`, { method: "POST" });
      return;
    }
    const post = await this.getPostRaw(postId);
    if (!post) return;
    const likedBy = (post.liked_by as string[]) ?? [];
    const idx = likedBy.indexOf(uid);
    if (idx >= 0) likedBy.splice(idx, 1);
    else likedBy.push(uid);
    await this.client
      .from("community_posts")
      .update({ liked_by: likedBy, like_count: likedBy.length })
      .eq("id", postId);
  }
  private async getPostRaw(postId: string): Promise<Record<string, unknown> | null> {
    const { data } = await this.client.from("community_posts").select("*").eq("id", postId).maybeSingle();
    return (data as Record<string, unknown>) ?? null;
  }
  async listComments(postId: string): Promise<CommunityComment[]> {
    const { data } = await this.client
      .from("community_comments")
      .select("*")
      .eq("post_id", postId)
      .order("created_at", { ascending: true });
    return ((data ?? []) as Record<string, unknown>[]).map((r) => this.mapComment(r));
  }
  async addComment(
    postId: string,
    uid: string,
    data: { authorName: string; authorAvatar: string | null; content: string }
  ): Promise<void> {
    if (this.clerkMode) {
      await this.route(`/api/posts/${postId}/comments`, {
        method: "POST",
        body: JSON.stringify(data),
      });
      return;
    }
    const { error } = await this.client.from("community_comments").insert({
      post_id: postId,
      uid,
      author_name: data.authorName,
      author_avatar: data.authorAvatar,
      content: data.content,
    });
    if (error) throw error;
    const { count } = await this.client
      .from("community_comments")
      .select("id", { count: "exact", head: true })
      .eq("post_id", postId);
    await this.client
      .from("community_posts")
      .update({ comment_count: count ?? 0 })
      .eq("id", postId);
  }

  /* ---------- admin ---------- */
  async isAdmin(user: AuthUser): Promise<boolean> {
    if (this.clerkMode) {
      try {
        const res = await this.routeJson<{ isAdmin: boolean }>("/api/admin/is-admin");
        return res.isAdmin;
      } catch {
        return false;
      }
    }
    if (!user?.email) return false;
    const { data } = await this.client
      .from("admin_users")
      .select("email")
      .eq("email", user.email.toLowerCase())
      .maybeSingle();
    return Boolean(data);
  }
  async getAdminStats(): Promise<AdminStats> {
    const users = await this.listUsers();
    const counts = await this.getWaitlistCounts();
    const { data: rows } = await this.client
      .from("waitlists")
      .select("*")
      .eq("status", "joined")
      .order("created_at", { ascending: false })
      .limit(200);
    const joined = (rows ?? []) as Record<string, unknown>[];
    const membersByRoom: AdminStats["membersByRoom"] = { dropshipping: [], freelancing: [], trading: [] };
    // waitlists stores only user_id — resolve display names from the profiles
    // rows (the application-user relationship), never from the waitlist row.
    const emailOf: Record<string, string> = {};
    const usernameOf: Record<string, string> = {};
    for (const u of users) {
      emailOf[u.uid] = u.email;
      usernameOf[u.uid] = u.username;
    }
    for (const w of joined) {
      const hub = String(w.hub) as HubKey;
      const userUid = String(w.user_id);
      membersByRoom[hub].push({
        uid: userUid,
        username: usernameOf[userUid] ?? "unknown",
        email: emailOf[userUid] ?? "",
        joinedAt: String(w.created_at ?? new Date().toISOString()),
      });
    }
    const waitlistActivity: AdminStats["waitlistActivity"] = joined.map((w, i) => {
      const userUid = String(w.user_id);
      return {
        id: String(w.id ?? i),
        username: usernameOf[userUid] ?? "unknown",
        email: emailOf[userUid] ?? "",
        room: String(w.hub) as HubKey,
        joinedAt: String(w.created_at ?? new Date().toISOString()),
      };
    });
    return {
      users: users.length,
      total: joined.length,
      dropshipping: counts.dropshipping,
      freelancing: counts.freelancing,
      trading: counts.trading,
      membersByRoom,
      waitlistActivity,
      recentUsers: users.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    };
  }

  /* ---------- public waitlist leads ---------- */
  async submitWaitlistLead(email: string): Promise<{ ok: boolean; duplicate: boolean }> {
    const res = await this.route("/api/waitlist-leads", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error ?? "Could not join the waitlist.");
    }
    return (await res.json()) as { ok: boolean; duplicate: boolean };
  }

  async getWaitlistLeadCount(): Promise<number> {
    try {
      const res = await this.routeJson<{ count: number }>("/api/waitlist-leads");
      return res.count;
    } catch {
      return 0;
    }
  }

  /* ---------- files ---------- */
  async uploadAvatar(uid: string, file: File): Promise<string> {
    const { data } = await this.client.auth.getSession();
    const token = data.session?.access_token;
    const res = await fetch("/api/profile/avatar", {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: (() => {
        const fd = new FormData();
        fd.append("file", file);
        return fd;
      })(),
    });
    if (!res.ok) throw new Error("Upload failed");
    const json = (await res.json()) as { url: string };
    return json.url;
  }
}
