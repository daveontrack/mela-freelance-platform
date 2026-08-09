import type {
  AuthUser,
  Community,
  CommunityComment,
  CommunityPost,
  Conversation,
  FeedEvent,
  FreelancerProfile,
  Gig,
  HubKey,
  Invoice,
  InvoiceInput,
  Message,
  Profile,
  WaitlistRow,
} from "@/types";

export interface AdminStats {
  users: number;
  total: number;
  dropshipping: number;
  freelancing: number;
  trading: number;
  membersByRoom: Record<
    HubKey,
    { uid: string; username: string; email: string; joinedAt: string }[]
  >;
  waitlistActivity: {
    id: string;
    username: string;
    email: string;
    room: HubKey;
    joinedAt: string;
  }[];
  recentUsers: Profile[];
}

/**
 * DataAdapter is the single seam between the app and the backend.
 * Two implementations exist:
 *  - LocalAdapter  (dev shim, persists to localStorage) — used when Supabase is not configured.
 *  - SupabaseAdapter (production) — used when SUPABASE_URL / ANON_KEY are present.
 * Swap providers purely via environment variables; every service goes through this interface.
 */
export interface DataAdapter {
  readonly mode: "local" | "supabase";

  /* ---------- auth ---------- */
  signInWithGoogle(): Promise<AuthUser>;
  signOut(): Promise<void>;
  getSession(): Promise<AuthUser | null>;
  onAuthChange(callback: (user: AuthUser | null) => void): () => void;

  /* ---------- profiles ---------- */
  getProfile(uid: string): Promise<Profile | null>;
  getProfileByUsername(username: string): Promise<Profile | null>;
  upsertProfile(uid: string, patch: Partial<Profile>): Promise<Profile>;
  listUsers(): Promise<Profile[]>;
  isUsernameAvailable(uid: string, username: string): Promise<boolean>;
  deleteUser(uid: string): Promise<void>;

  /* ---------- follows ---------- */
  follow(followerId: string, followingId: string): Promise<void>;
  unfollow(followerId: string, followingId: string): Promise<void>;
  listFollowers(uid: string): Promise<Profile[]>;
  listFollowing(uid: string): Promise<Profile[]>;

  /* ---------- waitlists ---------- */
  joinWaitlist(userId: string, hub: HubKey): Promise<void>;
  leaveWaitlist(userId: string, hub: HubKey): Promise<void>;
  getWaitlists(userId: string): Promise<HubKey[]>;
  getWaitlistCounts(): Promise<Record<HubKey, number>>;

  /* ---------- messaging ---------- */
  getOrCreateConversation(a: string, b: string): Promise<Conversation>;
  listConversations(uid: string): Promise<Conversation[]>;
  getMessages(conversationId: string): Promise<Message[]>;
  sendMessage(
    conversationId: string,
    senderId: string,
    content: string,
    recipients: string[]
  ): Promise<void>;
  onMessages(
    conversationId: string,
    callback: (messages: Message[]) => void
  ): () => void;
  markConversationRead(conversationId: string, uid: string): Promise<void>;

  /* ---------- freelancing ---------- */
  getFreelancerProfile(uid: string): Promise<FreelancerProfile | null>;
  upsertFreelancerProfile(uid: string, data: Partial<FreelancerProfile>): Promise<void>;
  listFreelancerProfiles(): Promise<FreelancerProfile[]>;
  listGigs(activeOnly?: boolean): Promise<Gig[]>;
  listMyGigs(uid: string): Promise<Gig[]>;
  createGig(uid: string, data: Omit<Gig, "id" | "ownerUid" | "createdAt" | "updatedAt">): Promise<Gig>;
  updateGigStatus(gigId: string, status: Gig["status"]): Promise<void>;
  updateGig(
    gigId: string,
    uid: string,
    patch: Partial<Omit<Gig, "id" | "ownerUid" | "createdAt" | "updatedAt">>
  ): Promise<Gig>;
  deleteGig(gigId: string, uid: string): Promise<void>;
  listHubFeed(): Promise<FeedEvent[]>;
  addFeedEvent(event: Omit<FeedEvent, "id" | "createdAt">): Promise<void>;

  /* ---------- invoices ---------- */
  listInvoices(uid: string): Promise<Invoice[]>;
  saveInvoice(uid: string, invoice: InvoiceInput): Promise<Invoice>;
  deleteInvoice(uid: string, invoiceId: string): Promise<void>;

  /* ---------- communities ---------- */
  listCommunities(): Promise<Community[]>;
  getCommunity(slug: string): Promise<Community | null>;
  createCommunity(data: Omit<Community, "id">): Promise<void>;
  updateCommunity(id: string, patch: Partial<Community>): Promise<void>;
  deleteCommunity(id: string): Promise<void>;

  /* ---------- community posts ---------- */
  listPosts(roomSlug: string): Promise<CommunityPost[]>;
  createPost(
    uid: string,
    roomSlug: string,
    data: { title: string; content: string; authorName: string; authorAvatar: string | null }
  ): Promise<CommunityPost>;
  togglePostLike(postId: string, uid: string): Promise<void>;
  listComments(postId: string): Promise<CommunityComment[]>;
  addComment(
    postId: string,
    uid: string,
    data: { authorName: string; authorAvatar: string | null; content: string }
  ): Promise<void>;

  /* ---------- admin ---------- */
  isAdmin(user: AuthUser): Promise<boolean>;
  getAdminStats(): Promise<AdminStats>;

  /* ---------- public waitlist leads ---------- */
  submitWaitlistLead(email: string): Promise<{ ok: boolean; duplicate: boolean }>;
  getWaitlistLeadCount(): Promise<number>;

  /* ---------- files ---------- */
  uploadAvatar(uid: string, file: File): Promise<string>;
}

export type { AdminStats as AdminStatsType };
export type { WaitlistRow as WaitlistRowType };
export type { Conversation as ConversationType };
export type { Message as MessageType };
export type { Gig as GigType };
export type { FreelancerProfile as FreelancerProfileType };
export type { Community as CommunityType };
export type { CommunityPost as CommunityPostType };
export type { CommunityComment as CommunityCommentType };
export type { AuthUser as AuthUserType };
export type { Profile as ProfileType };
