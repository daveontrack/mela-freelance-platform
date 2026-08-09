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
  WaitlistRow,
} from "@/types";
import { COMMUNITY_SEEDS } from "@/types";
import { computeScore, nowIso, uid } from "@/lib/utils";
import type { DataAdapter, AdminStats } from "./types";

const NS = "ogf4m:v1";

function key(k: string) {
  return `${NS}:${k}`;
}

function read<T>(k: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key(k));
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function write<T>(k: string, value: T) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key(k), JSON.stringify(value));
  } catch (e) {
    console.warn("[ogf4m] localStorage write failed", e);
  }
}

const DEFAULT_ADMIN_EMAILS = ["nathansam3505@gmail.com", "demo@ogf4m.app"];

function adminEmails(): string[] {
  const configured = process.env.NEXT_PUBLIC_ADMIN_EMAILS?.split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (configured?.length) return configured;
  return DEFAULT_ADMIN_EMAILS;
}

/* ------------------------------------------------------------------ */
/* Storage shapes                                                       */
/* ------------------------------------------------------------------ */
type Stores = {
  session: AuthUser | null;
  profiles: Record<string, Profile>;
  follows: { id: string; follower_id: string; following_id: string; createdAt: string }[];
  waitlists: WaitlistRow[];
  conversations: Record<string, Conversation>;
  messages: Record<string, Message[]>;
  freelancers: Record<string, FreelancerProfile>;
  gigs: Record<string, Gig>;
  feed: FeedEvent[];
  invoices: Record<string, Invoice[]>;
  communities: Community[];
  posts: CommunityPost[];
  comments: Record<string, CommunityComment[]>;
  waitlistLeads: { email: string; createdAt: string }[];
};

function defaultStores(): Stores {
  return {
    session: null,
    profiles: {},
    follows: [],
    waitlists: [],
    conversations: {},
    messages: {},
    freelancers: {},
    gigs: {},
    feed: [],
    invoices: {},
    communities: COMMUNITY_SEEDS.map((c) => ({ ...c })),
    posts: [],
    comments: {},
    waitlistLeads: [],
  };
}

function loadStores(): Stores {
  const base = defaultStores();
  return {
    ...base,
    session: read<AuthUser | null>("session", base.session),
    profiles: read<Record<string, Profile>>("profiles", base.profiles),
    follows: read("follows", base.follows),
    waitlists: read<WaitlistRow[]>("waitlists", base.waitlists),
    conversations: read("conversations", base.conversations),
    messages: read("messages", base.messages),
    freelancers: read("freelancers", base.freelancers),
    gigs: read("gigs", base.gigs),
    feed: read<FeedEvent[]>("feed", base.feed),
    invoices: read("invoices", base.invoices),
    communities: read<Community[]>("communities", base.communities),
    posts: read<CommunityPost[]>("posts", base.posts),
    comments: read<Record<string, CommunityComment[]>>("comments", base.comments),
    waitlistLeads: read<{ email: string; createdAt: string }[]>("waitlistLeads", base.waitlistLeads),
  };
}

function saveStores(s: Stores) {
  write("session", s.session);
  write("profiles", s.profiles);
  write("follows", s.follows);
  write("waitlists", s.waitlists);
  write("conversations", s.conversations);
  write("messages", s.messages);
  write("freelancers", s.freelancers);
  write("gigs", s.gigs);
  write("feed", s.feed);
  write("invoices", s.invoices);
  write("communities", s.communities);
  write("posts", s.posts);
  write("comments", s.comments);
  write("waitlistLeads", s.waitlistLeads);
}

const AUTH_EVENT = "ogf4m:auth";

function dispatchAuth() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(AUTH_EVENT));
  }
}

function hydrate(p: Profile): Profile {
  const followers = (p.followers ?? []).filter((f) => f !== p.uid);
  const following = (p.following ?? []).filter((f) => f !== p.uid);
  return {
    ...p,
    followers,
    following,
    followerCount: followers.length,
    followingCount: following.length,
    score: computeScore({ hubs: p.hubs ?? [], followers, createdAt: p.createdAt }),
  };
}

/* ------------------------------------------------------------------ */
/* Seed data                                                            */
/* ------------------------------------------------------------------ */
function ensureSeedData(s: Stores) {
  if (Object.keys(s.profiles).length > 1) return; // already seeded
  const t = Date.now();
  const mk = (
    id: string,
    username: string,
    displayName: string,
    email: string,
    hubs: HubKey[],
    bio: string,
    avatar: string | null,
    daysAgo: number
  ): Profile => ({
    uid: id,
    username,
    displayName,
    email,
    avatar,
    phone: "",
    bio,
    score: 0,
    hubs,
    followers: [],
    following: [],
    followerCount: 0,
    followingCount: 0,
    createdAt: new Date(t - daysAgo * 86400000).toISOString(),
  });

  const seed: Profile[] = [
    mk("seed-natnael", "natnael", "Nati Mengistu", "nati@ogf4m.demo", ["freelancing"], "Full-stack developer building for the Addis market. React, Node, and a lot of coffee.", "📱", 12),
    mk("seed-saron", "saron", "Saron Tesfaye", "saron@ogf4m.demo", ["freelancing", "dropshipping"], "Designer turned operator. UI/UX + a small sourcing business on the side.", "🎨", 9),
    mk("seed-abel", "abel", "Abel Girma", "abel@ogf4m.demo", ["trading"], "ICT price action student. Discipline over luck — learning the killzones.", "📈", 7),
    mk("seed-hanna", "hanna", "Hanna Ayele", "hanna@ogf4m.demo", ["freelancing"], "Content writer and copywriter. I help brands find their voice in Amharic and English.", "✍️", 6),
    mk("seed-yonatan", "yonatan", "Yonatan Haile", "yonatan@ogf4m.demo", ["dropshipping"], "Sourcing local goods, shipping them fast. Delivery partner network builder.", "📦", 5),
    mk("seed-ruth", "ruth", "Ruth Kebede", "ruth@ogf4m.demo", ["trading", "freelancing"], "Data analyst by day, trader by night. Numbers are a love language.", "🧮", 4),
    mk("seed-david", "david", "David Alemu", "david@ogf4m.demo", ["freelancing"], "Motion designer & video editor. 100+ projects delivered.", "🎬", 3),
  ];

  for (const p of seed) s.profiles[p.uid] = hydrate(p);

  // Interconnect a bit so followers/following look alive.
  const ids = seed.map((p) => p.uid);
  const pairs: [string, string][] = [
    ["seed-demo", "seed-natnael"],
    ["seed-natnael", "seed-demo"],
    ["seed-demo", "seed-saron"],
    ["seed-saron", "seed-demo"],
    ["seed-demo", "seed-hanna"],
    ["seed-natnael", "seed-hanna"],
    ["seed-hanna", "seed-saron"],
    ["seed-abel", "seed-ruth"],
    ["seed-ruth", "seed-abel"],
    ["seed-david", "seed-hanna"],
  ];
  for (const [a, b] of pairs) {
    if (s.profiles[a] && s.profiles[b] && !s.profiles[a].following.includes(b)) {
      s.profiles[a].following.push(b);
      s.profiles[b].followers.push(a);
      s.follows.push({ id: uid(), follower_id: a, following_id: b, createdAt: nowIso() });
    }
  }
  for (const p of ids) {
    if (s.profiles[p]) s.profiles[p] = hydrate(s.profiles[p]);
  }

  // A couple of gigs on the marketplace.
  const gigSeed: Omit<Gig, "id" | "createdAt" | "updatedAt">[] = [
    {
      ownerUid: "seed-natnael", ownerUsername: "natnael", ownerDisplayName: "Nati Mengistu", ownerAvatar: "📱",
      title: "I will build a modern website for your business", category: "Web Development",
      description: "Full-stack build with a focus on speed, local payment integrations, and clean design. Includes one revision round.",
      skills: ["React", "Next.js", "Node.js"], priceType: "fixed", price: 25000, currency: "ETB", deliveryDays: 7, status: "active",
    },
    {
      ownerUid: "seed-saron", ownerUsername: "saron", ownerDisplayName: "Saron Tesfaye", ownerAvatar: "🎨",
      title: "I will design a stunning UI/UX for your app", category: "UI/UX Design",
      description: "Wireframes to polished screens in Figma. Mobile-first, accessible, and ready for dev handoff.",
      skills: ["Figma", "UI/UX", "Prototyping"], priceType: "hourly", price: 1200, currency: "ETB", deliveryDays: 5, status: "active",
    },
    {
      ownerUid: "seed-hanna", ownerUsername: "hanna", ownerDisplayName: "Hanna Ayele", ownerAvatar: "✍️",
      title: "I will write copy that converts (Amharic & English)", category: "Copywriting",
      description: "Landing pages, product descriptions, and brand voice. Research-backed and SEO-friendly.",
      skills: ["Copywriting", "SEO", "Amharic"], priceType: "fixed", price: 8000, currency: "ETB", deliveryDays: 3, status: "active",
    },
    {
      ownerUid: "seed-david", ownerUsername: "david", ownerDisplayName: "David Alemu", ownerAvatar: "🎬",
      title: "I will edit your video for social media", category: "Video Editing",
      description: "Short-form and long-form edits with captions, motion graphics, and sound design.",
      skills: ["Premiere", "After Effects", "CapCut"], priceType: "hourly", price: 900, currency: "ETB", deliveryDays: 2, status: "active",
    },
    {
      ownerUid: "seed-ruth", ownerUsername: "ruth", ownerDisplayName: "Ruth Kebede", ownerAvatar: "🧮",
      title: "I will analyze your data and build dashboards", category: "Data Analysis",
      description: "Excel to Looker Studio dashboards. KPIs, trends, and clear recommendations.",
      skills: ["Excel", "SQL", "Looker"], priceType: "negotiable", price: 0, currency: "ETB", deliveryDays: 4, status: "active",
    },
    {
      ownerUid: "seed-abel", ownerUsername: "abel", ownerDisplayName: "Abel Girma", ownerAvatar: "📈",
      title: "I will tutor you in ICT price action basics", category: "Tutoring & Education",
      description: "One-on-one sessions covering market structure, order blocks, and risk management.",
      skills: ["ICT", "Price Action", "Risk"], priceType: "hourly", price: 1500, currency: "ETB", deliveryDays: 1, status: "active",
    },
  ];
  for (const g of gigSeed) {
    const id = uid();
    s.gigs[id] = { ...g, id, createdAt: nowIso(), updatedAt: nowIso() };
  }

  const feedSeed: Omit<FeedEvent, "id" | "createdAt">[] = [
    { hub: "freelancing", type: "gig_posted", actorUid: "seed-natnael", actorUsername: "natnael", actorAvatar: "📱", payload: { gigTitle: "I will build a modern website for your business" } },
    { hub: "freelancing", type: "member_joined", actorUid: "seed-saron", actorUsername: "saron", actorAvatar: "🎨", payload: {} },
    { hub: "freelancing", type: "gig_posted", actorUid: "seed-hanna", actorUsername: "hanna", actorAvatar: "✍️", payload: { gigTitle: "I will write copy that converts (Amharic & English)" } },
    { hub: "freelancing", type: "member_joined", actorUid: "seed-ruth", actorUsername: "ruth", actorAvatar: "🧮", payload: {} },
  ];
  for (const f of feedSeed) s.feed.push({ ...f, id: uid(), createdAt: nowIso() });

  // A few posts to warm up the Freelancer Room.
  const postSeed: Omit<CommunityPost, "id" | "likeCount" | "likedBy" | "commentCount">[] = [
    {
      roomSlug: "freelancing",
      uid: "seed-natnael",
      authorName: "Nati Mengistu",
      authorAvatar: "📱",
      title: "How do you price when a client quotes a 'local' budget?",
      content:
        "I keep hitting the same wall — clients compare against rates they've heard from friends, not the market. Curious how other builders here anchor their pricing without losing the gig.",
      createdAt: nowIso(),
    },
    {
      roomSlug: "freelancing",
      uid: "seed-saron",
      authorName: "Saron Tesfaye",
      authorAvatar: "🎨",
      title: "Sharing my rate sheet — feedback welcome",
      content:
        "I put together a simple rate card for design work (logo, brand, app screens). It's helped me stop underselling. Happy to share the template if useful.",
      createdAt: nowIso(),
    },
    {
      roomSlug: "freelancing",
      uid: "seed-hanna",
      authorName: "Hanna Ayele",
      authorAvatar: "✍️",
      title: "Amharic + English copywriting is underrated",
      content:
        "Most clients think bilingual copy doubles the cost. It actually compounds the reach. If you write in both, charge for the second language too.",
      createdAt: nowIso(),
    },
    {
      roomSlug: "freelancing",
      uid: "seed-david",
      authorName: "David Alemu",
      authorAvatar: "🎬",
      title: "Client retention trick that actually works",
      content:
        "I send a 30-second Loom at delivery — walk them through what I built and why. Repeat client rate went from ~20% to over half. Cheap, but people love it.",
      createdAt: nowIso(),
    },
  ];
  for (const p of postSeed) {
    const id = uid();
    s.posts.push({ ...p, id, likeCount: 0, likedBy: [], commentCount: 0 });
    if (p.title.includes("rate")) {
      s.comments[id] = [
        {
          id: uid(),
          postId: id,
          uid: "seed-ruth",
          authorName: "Ruth Kebede",
          authorAvatar: "🧮",
          content: "Yes please, share it! I struggle most with the anchoring step.",
          createdAt: nowIso(),
        },
      ];
    }
  }

  saveStores(s);
}

/* ------------------------------------------------------------------ */
/* LocalAdapter                                                         */
/* ------------------------------------------------------------------ */
export class LocalAdapter implements DataAdapter {
  readonly mode = "local" as const;

  private get stores(): Stores {
    const s = loadStores();
    ensureSeedData(s);
    return s;
  }

  private emit() {
    dispatchAuth();
  }

  /* ---------- auth ---------- */
  async signInWithGoogle(): Promise<AuthUser> {
    const s = this.stores;
    const existing = s.profiles["seed-demo"];
    const user: AuthUser = {
      uid: "seed-demo",
      email: "demo@ogf4m.app",
      displayName: existing?.displayName ?? "Demo Builder",
      avatarUrl: existing?.avatar ?? null,
      photoURL: existing?.avatar ?? null,
    };
    if (!existing) {
      const p: Profile = {
        uid: user.uid,
        username: "",
        displayName: user.displayName ?? "Demo Builder",
        email: user.email ?? "",
        avatar: null,
        phone: "",
        bio: "",
        score: 0,
        hubs: [],
        followers: [],
        following: [],
        followerCount: 0,
        followingCount: 0,
        createdAt: nowIso(),
      };
      s.profiles[p.uid] = p;
    }
    s.session = user;
    saveStores(s);
    this.emit();
    return user;
  }

  async signOut(): Promise<void> {
    const s = this.stores;
    s.session = null;
    saveStores(s);
    this.emit();
  }

  async getSession(): Promise<AuthUser | null> {
    return this.stores.session;
  }

  onAuthChange(callback: (user: AuthUser | null) => void): () => void {
    const handler = () => {
      const u = loadStores().session;
      if (JSON.stringify(u) !== JSON.stringify(this._lastAuth)) {
        this._lastAuth = u;
        callback(u);
      }
    };
    this._lastAuth = loadStores().session;
    window.addEventListener(AUTH_EVENT, handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener(AUTH_EVENT, handler);
      window.removeEventListener("storage", handler);
    };
  }
  private _lastAuth: AuthUser | null = null;

  /* ---------- profiles ---------- */
  async getProfile(uid: string): Promise<Profile | null> {
    const p = this.stores.profiles[uid];
    return p ? hydrate(p) : null;
  }

  async getProfileByUsername(username: string): Promise<Profile | null> {
    const p = Object.values(this.stores.profiles).find(
      (x) => x.username?.toLowerCase() === username.toLowerCase()
    );
    return p ? hydrate(p) : null;
  }

  async upsertProfile(uid: string, patch: Partial<Profile>): Promise<Profile> {
    const s = this.stores;
    const existing = s.profiles[uid] ?? {
      uid,
      username: "",
      displayName: "",
      email: "",
      avatar: null,
      phone: "",
      bio: "",
      score: 0,
      hubs: [],
      followers: [],
      following: [],
      followerCount: 0,
      followingCount: 0,
      createdAt: nowIso(),
    };
    s.profiles[uid] = hydrate({ ...existing, ...patch });
    saveStores(s);
    return s.profiles[uid];
  }

  async listUsers(): Promise<Profile[]> {
    return Object.values(this.stores.profiles)
      .filter((p) => p.username)
      .map(hydrate)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async isUsernameAvailable(uid: string, username: string): Promise<boolean> {
    const target = username.trim().toLowerCase();
    const s = this.stores;
    return !Object.values(s.profiles).some(
      (p) => p.uid !== uid && p.username?.toLowerCase() === target
    );
  }

  async deleteUser(uid: string): Promise<void> {
    const s = this.stores;
    delete s.profiles[uid];
    delete s.freelancers[uid];
    s.follows = s.follows.filter((f) => f.follower_id !== uid && f.following_id !== uid);
    Object.values(s.profiles).forEach((p) => {
      p.followers = p.followers.filter((x) => x !== uid);
      p.following = p.following.filter((x) => x !== uid);
    });
    s.waitlists = s.waitlists.filter((w) => w.user_id !== uid);
    for (const g of Object.values(s.gigs)) {
      if (g.ownerUid === uid) delete s.gigs[g.id];
    }
    s.feed = s.feed.filter((f) => f.actorUid !== uid);
    s.posts = s.posts.filter((p) => {
      if (p.uid === uid) {
        delete s.comments[p.id];
        return false;
      }
      p.likedBy = p.likedBy.filter((x) => x !== uid);
      return true;
    });
    for (const [postId, list] of Object.entries(s.comments)) {
      s.comments[postId] = list.filter((c) => c.uid !== uid);
    }
    for (const [cid, conv] of Object.entries(s.conversations)) {
      if (conv.participants.includes(uid)) {
        delete s.conversations[cid];
        delete s.messages[cid];
      }
    }
    if (s.session?.uid === uid) s.session = null;
    saveStores(s);
    this.emit();
  }

  /* ---------- follows ---------- */
  private async toggleFollow(followerId: string, followingId: string, mode: "add" | "remove") {
    if (followerId === followingId) return;
    const s = this.stores;
    const me = s.profiles[followerId];
    const them = s.profiles[followingId];
    if (!me || !them) return;
    const has = me.following.includes(followingId);
    if (mode === "add" && !has) {
      me.following.push(followingId);
      them.followers.push(followerId);
      s.follows.push({ id: uid(), follower_id: followerId, following_id: followingId, createdAt: nowIso() });
    } else if (mode === "remove" && has) {
      me.following = me.following.filter((x) => x !== followingId);
      them.followers = them.followers.filter((x) => x !== followerId);
      s.follows = s.follows.filter(
        (f) => !(f.follower_id === followerId && f.following_id === followingId)
      );
    }
    s.profiles[followerId] = hydrate(me);
    s.profiles[followingId] = hydrate(them);
    saveStores(s);
  }

  async follow(followerId: string, followingId: string): Promise<void> {
    await this.toggleFollow(followerId, followingId, "add");
  }
  async unfollow(followerId: string, followingId: string): Promise<void> {
    await this.toggleFollow(followerId, followingId, "remove");
  }
  async listFollowers(uid: string): Promise<Profile[]> {
    const p = await this.getProfile(uid);
    if (!p) return [];
    return (p.followers.map((f) => this.stores.profiles[f]).filter(Boolean) as Profile[]).map(hydrate);
  }
  async listFollowing(uid: string): Promise<Profile[]> {
    const p = await this.getProfile(uid);
    if (!p) return [];
    return (p.following.map((f) => this.stores.profiles[f]).filter(Boolean) as Profile[]).map(hydrate);
  }

  /* ---------- waitlists ---------- */
  async joinWaitlist(userId: string, hub: HubKey): Promise<void> {
    const s = this.stores;
    const existing = s.waitlists.find((w) => w.user_id === userId && w.hub === hub);
    if (existing) existing.status = "joined";
    else s.waitlists.push({ id: uid(), user_id: userId, hub, status: "joined", createdAt: nowIso() });
    const p = s.profiles[userId];
    if (p && !p.hubs.includes(hub)) {
      p.hubs = [...p.hubs, hub];
      s.profiles[userId] = hydrate(p);
    }
    saveStores(s);
  }
  async leaveWaitlist(userId: string, hub: HubKey): Promise<void> {
    const s = this.stores;
    const existing = s.waitlists.find((w) => w.user_id === userId && w.hub === hub);
    if (existing) existing.status = "left";
    const p = s.profiles[userId];
    if (p) {
      p.hubs = p.hubs.filter((h) => h !== hub);
      s.profiles[userId] = hydrate(p);
    }
    saveStores(s);
  }
  async getWaitlists(userId: string): Promise<HubKey[]> {
    return this.stores.waitlists
      .filter((w) => w.user_id === userId && w.status === "joined")
      .map((w) => w.hub);
  }
  async getWaitlistCounts(): Promise<Record<HubKey, number>> {
    const counts: Record<HubKey, number> = { dropshipping: 0, freelancing: 0, trading: 0 };
    for (const w of this.stores.waitlists) {
      if (w.status === "joined") counts[w.hub] = (counts[w.hub] ?? 0) + 1;
    }
    return counts;
  }

  /* ---------- messaging ---------- */
  async getOrCreateConversation(a: string, b: string): Promise<Conversation> {
    const s = this.stores;
    if (a === b) throw new Error("Cannot message yourself.");
    const existing = Object.values(s.conversations).find(
      (c) =>
        c.participants.includes(a) &&
        c.participants.includes(b) &&
        c.participants.length === 2
    );
    if (existing) {
      const otherUserId = existing.participants.find((p) => p !== a) ?? b;
      return { ...existing, otherUserId };
    }
    const conv: Conversation = {
      id: uid(),
      participants: [a, b],
      lastMessage: "",
      lastMessageAt: nowIso(),
      otherUserId: b,
    };
    s.conversations[conv.id] = conv;
    saveStores(s);
    return conv;
  }
  async listConversations(uid: string): Promise<Conversation[]> {
    const s = this.stores;
    return Object.values(s.conversations)
      .filter((c) => c.participants.includes(uid))
      .map((c) => ({
        ...c,
        otherUserId: c.participants.find((p) => p !== uid) ?? c.participants[0],
      }))
      .sort((a, b) => (b.lastMessageAt ?? "").localeCompare(a.lastMessageAt ?? ""));
  }
  async getMessages(conversationId: string): Promise<Message[]> {
    return this.stores.messages[conversationId] ?? [];
  }
  async sendMessage(
    conversationId: string,
    senderId: string,
    content: string,
    _recipients: string[]
  ): Promise<void> {
    const s = this.stores;
    const conv = s.conversations[conversationId];
    if (!conv) throw new Error("Conversation not found.");
    const msg: Message = {
      id: uid(),
      conversation_id: conversationId,
      sender_id: senderId,
      content,
      createdAt: nowIso(),
      read_at: null,
    };
    const list = s.messages[conversationId] ?? [];
    list.push(msg);
    s.messages[conversationId] = list;
    conv.lastMessage = content;
    conv.lastMessageAt = msg.createdAt;
    conv.lastSenderId = senderId;
    saveStores(s);
  }
  onMessages(conversationId: string, callback: (messages: Message[]) => void): () => void {
    let last = "";
    const poll = () => {
      const current = JSON.stringify(this.stores.messages[conversationId] ?? []);
      if (current !== last) {
        last = current;
        callback(JSON.parse(current) as Message[]);
      }
    };
    poll();
    const iv = window.setInterval(poll, 400);
    return () => window.clearInterval(iv);
  }
  async markConversationRead(conversationId: string, uid: string): Promise<void> {
    const s = this.stores;
    const list = s.messages[conversationId];
    if (!list) return;
    let changed = false;
    for (const m of list) {
      if (m.sender_id !== uid && !m.read_at) {
        m.read_at = nowIso();
        changed = true;
      }
    }
    if (changed) saveStores(s);
  }

  /* ---------- freelancing ---------- */
  async getFreelancerProfile(uid: string): Promise<FreelancerProfile | null> {
    return this.stores.freelancers[uid] ?? null;
  }
  async upsertFreelancerProfile(uid: string, data: Partial<FreelancerProfile>): Promise<void> {
    const s = this.stores;
    const existing = s.freelancers[uid];
    const next: FreelancerProfile = {
      ...(existing ?? {
        uid,
        username: "",
        displayName: "",
        avatar: null,
        headline: "",
        skills: [],
        hourlyRate: 0,
        currency: "ETB",
        availability: "available",
        portfolioLinks: [],
        categories: [],
        onboardingComplete: false,
        gigCount: 0,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      }),
      ...data,
      uid,
      updatedAt: nowIso(),
    };
    const profile = s.profiles[uid];
    if (profile) {
      next.username = next.username || profile.username;
      next.displayName = next.displayName || profile.displayName;
      next.avatar = next.avatar ?? profile.avatar;
    }
    // Derive gig_count from the actual gig rows so it is correct even when the
    // freelancer profile is created after the first gig (wizard order) and can
    // never drift.
    next.gigCount = Object.values(s.gigs).filter((g) => g.ownerUid === uid).length;
    s.freelancers[uid] = next;
    saveStores(s);
  }
  async listFreelancerProfiles(): Promise<FreelancerProfile[]> {
    return Object.values(this.stores.freelancers)
      .filter((f) => f.onboardingComplete)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  async listGigs(activeOnly = true): Promise<Gig[]> {
    return Object.values(this.stores.gigs)
      .filter((g) => (activeOnly ? g.status === "active" : true))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  async listMyGigs(uid: string): Promise<Gig[]> {
    return Object.values(this.stores.gigs)
      .filter((g) => g.ownerUid === uid)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  async createGig(ownerUid: string, data: Omit<Gig, "id" | "ownerUid" | "createdAt" | "updatedAt">): Promise<Gig> {
    const s = this.stores;
    const id = uid();
    const gig: Gig = {
      ...data,
      id,
      ownerUid,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    s.gigs[id] = gig;
    const fp = s.freelancers[ownerUid];
    if (fp) {
      fp.gigCount = (fp.gigCount ?? 0) + 1;
      fp.updatedAt = nowIso();
    }
    this.addFeedEventSync({
      hub: "freelancing",
      type: "gig_posted",
      actorUid: ownerUid,
      actorUsername: fp?.username ?? data.ownerUsername ?? "user",
      actorAvatar: fp?.avatar ?? null,
      payload: { gigId: id, gigTitle: data.title },
    });
    saveStores(s);
    return gig;
  }
  async updateGigStatus(gigId: string, status: GigStatus): Promise<void> {
    const s = this.stores;
    const gig = s.gigs[gigId];
    if (gig) {
      gig.status = status;
      gig.updatedAt = nowIso();
      saveStores(s);
    }
  }
  async updateGig(
    gigId: string,
    ownerUid: string,
    patch: Partial<Omit<Gig, "id" | "ownerUid" | "createdAt" | "updatedAt">>
  ): Promise<Gig> {
    const s = this.stores;
    const gig = s.gigs[gigId];
    if (!gig || gig.ownerUid !== ownerUid) throw new Error("Gig not found");
    const updated: Gig = {
      ...gig,
      ...patch,
      id: gig.id,
      ownerUid: gig.ownerUid,
      createdAt: gig.createdAt,
      updatedAt: nowIso(),
    };
    s.gigs[gigId] = updated;
    saveStores(s);
    return updated;
  }
  async deleteGig(gigId: string, ownerUid: string): Promise<void> {
    const s = this.stores;
    const gig = s.gigs[gigId];
    if (!gig || gig.ownerUid !== ownerUid) throw new Error("Gig not found");
    delete s.gigs[gigId];
    const fp = s.freelancers[ownerUid];
    if (fp) {
      fp.gigCount = Math.max(0, (fp.gigCount ?? 0) - 1);
      fp.updatedAt = nowIso();
    }
    saveStores(s);
  }
  async listHubFeed(): Promise<FeedEvent[]> {
    return [...this.stores.feed].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  async addFeedEvent(event: Omit<FeedEvent, "id" | "createdAt">): Promise<void> {
    this.addFeedEventSync(event);
    saveStores(this.stores);
  }
  private addFeedEventSync(event: Omit<FeedEvent, "id" | "createdAt">) {
    const s = this.stores;
    s.feed.unshift({ ...event, id: uid(), createdAt: nowIso() });
    if (s.feed.length > 40) s.feed.length = 40;
  }

  /* ---------- invoices ---------- */
  async listInvoices(uid: string): Promise<Invoice[]> {
    return (this.stores.invoices[uid] ?? []).slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  async saveInvoice(ownerUid: string, data: InvoiceInput): Promise<Invoice> {
    const s = this.stores;
    const list = s.invoices[ownerUid] ?? [];
    if (data.id) {
      const idx = list.findIndex((i) => i.id === data.id);
      const merged = { ...list[idx], ...data, id: data.id, uid: ownerUid } as Invoice;
      if (idx >= 0) list[idx] = merged;
      else list.push(merged);
      s.invoices[ownerUid] = list;
      saveStores(s);
      return merged;
    }
    const invoice: Invoice = { ...data, id: uid(), uid: ownerUid, createdAt: nowIso() };
    list.push(invoice);
    s.invoices[ownerUid] = list;
    saveStores(s);
    return invoice;
  }
  async deleteInvoice(uid: string, invoiceId: string): Promise<void> {
    const s = this.stores;
    s.invoices[uid] = (s.invoices[uid] ?? []).filter((i) => i.id !== invoiceId);
    saveStores(s);
  }

  /* ---------- communities ---------- */
  async listCommunities(): Promise<Community[]> {
    const s = this.stores;
    return [...s.communities].sort((a, b) => a.order_index - b.order_index);
  }
  async getCommunity(slug: string): Promise<Community | null> {
    return this.stores.communities.find((c) => c.slug === slug) ?? null;
  }
  async createCommunity(data: Omit<Community, "id">): Promise<void> {
    const s = this.stores;
    s.communities.push({ ...data, id: uid() });
    saveStores(s);
  }
  async updateCommunity(id: string, patch: Partial<Community>): Promise<void> {
    const s = this.stores;
    const c = s.communities.find((x) => x.id === id);
    if (c) {
      Object.assign(c, patch);
      saveStores(s);
    }
  }
  async deleteCommunity(id: string): Promise<void> {
    const s = this.stores;
    s.communities = s.communities.filter((x) => x.id !== id);
    saveStores(s);
  }

  /* ---------- community posts ---------- */
  async listPosts(roomSlug: string): Promise<CommunityPost[]> {
    return this.stores.posts
      .filter((p) => p.roomSlug === roomSlug)
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  async createPost(
    posterUid: string,
    roomSlug: string,
    data: { title: string; content: string; authorName: string; authorAvatar: string | null }
  ): Promise<CommunityPost> {
    const s = this.stores;
    const post: CommunityPost = {
      id: uid(),
      roomSlug,
      uid: posterUid,
      authorName: data.authorName,
      authorAvatar: data.authorAvatar,
      title: data.title,
      content: data.content,
      likeCount: 0,
      likedBy: [],
      commentCount: 0,
      createdAt: nowIso(),
    };
    s.posts.unshift(post);
    saveStores(s);
    return post;
  }
  async togglePostLike(postId: string, uid: string): Promise<void> {
    const s = this.stores;
    const post = s.posts.find((p) => p.id === postId);
    if (!post) return;
    const idx = post.likedBy.indexOf(uid);
    if (idx >= 0) post.likedBy.splice(idx, 1);
    else post.likedBy.push(uid);
    post.likeCount = post.likedBy.length;
    saveStores(s);
  }
  async listComments(postId: string): Promise<CommunityComment[]> {
    return (this.stores.comments[postId] ?? []).slice().sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }
  async addComment(
    postId: string,
    commenterUid: string,
    data: { authorName: string; authorAvatar: string | null; content: string }
  ): Promise<void> {
    const s = this.stores;
    const list = s.comments[postId] ?? [];
    list.push({
      id: uid(),
      postId,
      uid: commenterUid,
      authorName: data.authorName,
      authorAvatar: data.authorAvatar,
      content: data.content,
      createdAt: nowIso(),
    });
    s.comments[postId] = list;
    const post = s.posts.find((p) => p.id === postId);
    if (post) post.commentCount = list.length;
    saveStores(s);
  }

  /* ---------- admin ---------- */
  async isAdmin(user: AuthUser): Promise<boolean> {
    if (!user?.email) return false;
    return adminEmails().includes(user.email.toLowerCase());
  }
  async getAdminStats(): Promise<AdminStats> {
    const s = this.stores;
    const profiles = Object.values(s.profiles)
      .filter((p) => p.username)
      .map(hydrate);
    const joined = s.waitlists.filter((w) => w.status === "joined");
    const counts: Record<HubKey, number> = { dropshipping: 0, freelancing: 0, trading: 0 };
    for (const w of joined) counts[w.hub] = (counts[w.hub] ?? 0) + 1;
    const membersByRoom: AdminStats["membersByRoom"] = {
      dropshipping: [], freelancing: [], trading: [],
    };
    for (const w of joined) {
      const p = s.profiles[w.user_id];
      membersByRoom[w.hub].push({
        uid: w.user_id,
        username: p?.username ?? "unknown",
        email: p?.email ?? "",
        joinedAt: w.createdAt,
      });
    }
    const waitlistActivity: AdminStats["waitlistActivity"] = joined
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((w) => {
        const p = s.profiles[w.user_id];
        return {
          id: w.id,
          username: p?.username ?? "unknown",
          email: p?.email ?? "",
          room: w.hub,
          joinedAt: w.createdAt,
        };
      });
    return {
      users: profiles.length,
      total: joined.length,
      dropshipping: counts.dropshipping,
      freelancing: counts.freelancing,
      trading: counts.trading,
      membersByRoom,
      waitlistActivity,
      recentUsers: profiles.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    };
  }

  /* ---------- public waitlist leads ---------- */
  async submitWaitlistLead(email: string): Promise<{ ok: boolean; duplicate: boolean }> {
    const s = this.stores;
    const normalized = email.trim().toLowerCase();
    if (s.waitlistLeads.some((l) => l.email === normalized)) {
      return { ok: false, duplicate: true };
    }
    s.waitlistLeads.push({ email: normalized, createdAt: nowIso() });
    saveStores(s);
    return { ok: true, duplicate: false };
  }

  async getWaitlistLeadCount(): Promise<number> {
    return this.stores.waitlistLeads.length;
  }

  /* ---------- files ---------- */
  async uploadAvatar(uid: string, file: File): Promise<string> {
    if (file.size > 1024 * 1024) {
      throw new Error("Image must be smaller than 1MB in local mode.");
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Failed to read file."));
      reader.readAsDataURL(file);
    });
    const s = this.stores;
    const p = s.profiles[uid];
    if (p) {
      p.avatar = dataUrl;
      saveStores(s);
    }
    return dataUrl;
  }
}

export function getAdminEmails() {
  return adminEmails();
}
