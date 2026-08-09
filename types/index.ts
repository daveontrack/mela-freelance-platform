export type HubKey = "freelancing" | "dropshipping" | "trading";

export type Currency = "ETB" | "USD";
export type Availability = "available" | "busy" | "unavailable";
export type GigPriceType = "fixed" | "hourly" | "negotiable";
export type GigStatus = "active" | "paused" | "completed";

export type FeedEventType = "member_joined" | "gig_posted" | "profile_updated";

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  avatarUrl?: string | null;
  photoURL?: string | null;
}

export interface Profile {
  uid: string;
  username: string;
  displayName: string;
  email: string;
  avatar: string | null;
  phone: string;
  bio: string;
  score: number;
  hubs: HubKey[];
  followers: string[];
  following: string[];
  followerCount: number;
  followingCount: number;
  createdAt: string;
}

export interface FollowRow {
  id: string;
  follower_id: string;
  following_id: string;
  createdAt: string;
}

export interface WaitlistRow {
  id: string;
  user_id: string;
  hub: HubKey;
  status: "joined" | "left";
  createdAt: string;
}

export interface Conversation {
  id: string;
  participants: string[];
  lastMessage?: string;
  lastMessageAt?: string;
  lastSenderId?: string;
  otherUserId?: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  createdAt: string;
  read_at: string | null;
}

export interface Community {
  id: string;
  slug: string;
  title: string;
  tagline: string | null;
  description: string;
  icon: string;
  accent: string;
  member_count: number;
  order_index: number;
  enabled: boolean;
  emoji?: string;
  pillars?: { title: string; body: string }[];
  members?: number;
}

export interface CommunityPost {
  id: string;
  roomSlug: string;
  uid: string;
  authorName: string;
  authorAvatar: string | null;
  title: string;
  content: string;
  likeCount: number;
  likedBy: string[];
  commentCount: number;
  createdAt: string;
}

export interface CommunityComment {
  id: string;
  postId: string;
  uid: string;
  authorName: string;
  authorAvatar: string | null;
  content: string;
  createdAt: string;
}

export interface FreelancerProfile {
  uid: string;
  username: string;
  displayName: string;
  avatar: string | null;
  headline: string;
  skills: string[];
  hourlyRate: number;
  currency: Currency;
  availability: Availability;
  portfolioLinks: string[];
  categories: string[];
  onboardingComplete: boolean;
  gigCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Gig {
  id: string;
  ownerUid: string;
  ownerUsername: string;
  ownerDisplayName: string;
  ownerAvatar: string | null;
  title: string;
  description: string;
  category: string;
  skills: string[];
  priceType: GigPriceType;
  price: number;
  currency: Currency;
  deliveryDays: number | null;
  status: GigStatus;
  createdAt: string;
  updatedAt: string;
}

export interface FeedEvent {
  id: string;
  hub: HubKey;
  type: FeedEventType;
  actorUid: string;
  actorUsername: string;
  actorAvatar: string | null;
  payload: { gigId?: string; gigTitle?: string; action?: string };
  createdAt: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
}

export interface Invoice {
  id: string;
  uid: string;
  number: string;
  clientName: string;
  clientEmail: string;
  companyName: string;
  companyEmail: string;
  issueDate: string;
  dueDate: string;
  items: InvoiceItem[];
  taxRate: number;
  discount: number;
  notes: string;
  paymentInstructions: string;
  currency: Currency;
  status: "draft" | "sent" | "paid";
  createdAt: string;
}

/**
 * Accepted payload for saving an invoice. Callers pass a full invoice
 * (including `id`) when updating an existing one.
 */
export type InvoiceInput = Omit<Invoice, "id" | "uid" | "createdAt"> & { id?: string };

export interface PaymentMethod {
  id: "telebirr" | "cbe" | "bank";
  label: string;
  enabled: boolean;
  details: string;
}

export interface AdminStats {
  users: number;
  total: number;
  dropshipping: number;
  freelancing: number;
  trading: number;
  membersByRoom: Record<HubKey, { username: string; email: string; joinedAt: string; uid: string }[]>;
  waitlistActivity: {
    id: string;
    username: string;
    email: string;
    room: HubKey;
    joinedAt: string;
  }[];
  recentUsers: Profile[];
}

export interface HubInfo {
  key: HubKey;
  title: string;
  description: string;
  color: string;
  features: string[];
  status: "live" | "soon";
  emoji: string;
}

export const HUBS: Record<HubKey, HubInfo> = {
  dropshipping: {
    key: "dropshipping",
    title: "Dropshipping",
    description: "Local Sourcing Catalog · 1-Click Delivery Partner · Instant E-Commerce Store",
    color: "#e6cca0",
    features: ["Local Sourcing Catalog", "1-Click Delivery Partner", "Instant E-Commerce Store"],
    status: "soon",
    emoji: "📦",
  },
  freelancing: {
    key: "freelancing",
    title: "Freelancing",
    description: "1-Click Invoice Generator · Telebirr & CBE Birr ready · Portfolio Builder",
    color: "#c9a86a",
    features: ["1-Click Invoice Generator", "Telebirr & CBE Birr ready", "Portfolio Builder"],
    status: "live",
    emoji: "⚡",
  },
  trading: {
    key: "trading",
    title: "Trading",
    description: "ICT Price Action · Daily Micro-Quiz · Weekly Leaderboard · Live Sessions",
    color: "#b08d55",
    features: ["ICT Price Action", "Daily Micro-Quiz", "Weekly Leaderboard", "Live Sessions"],
    status: "soon",
    emoji: "📈",
  },
};

export const FREELANCE_CATEGORIES = [
  "Web Development",
  "Mobile Development",
  "UI/UX Design",
  "Graphic Design",
  "Content Writing",
  "Copywriting",
  "Video Editing",
  "Animation",
  "Digital Marketing",
  "Social Media",
  "SEO",
  "Data Analysis",
  "Business Consulting",
  "Translation",
  "Photography",
  "Music & Audio",
  "Virtual Assistant",
  "Accounting",
  "Legal Consulting",
  "Tutoring & Education",
] as const;

export const COMMUNITY_SEEDS: Community[] = [
  {
    id: "seed-freelancing",
    slug: "freelancing",
    title: "The Freelancer Room",
    tagline: "Where builders price their craft with dignity.",
    description:
      "A room for independent builders across Ethiopia. Sharpen your craft, price with confidence, and grow a practice that travels with you.",
    icon: "briefcase",
    accent: "gold",
    member_count: 0,
    order_index: 1,
    enabled: true,
    emoji: "⚡",
    members: 0,
    pillars: [
      { title: "Skill Exchange", body: "Trade the craft you know for the craft you're learning." },
      { title: "Rate Transparency", body: "Open conversations about pricing across local and global markets." },
      { title: "Client Trust", body: "Reputation that compounds — verified work and honest reviews." },
    ],
  },
  {
    id: "seed-dropshipping",
    slug: "dropshipping",
    title: "The Merchant Room",
    tagline: "Source local, sell global, deliver fast.",
    description:
      "A room for merchants building instant storefronts on local sourcing and fast delivery. Coming to the ecosystem soon.",
    icon: "package",
    accent: "ember",
    member_count: 0,
    order_index: 2,
    enabled: true,
    emoji: "📦",
    members: 0,
    pillars: [
      { title: "Local Sourcing", body: "A catalog of verified local suppliers across the regions." },
      { title: "Delivery Partner", body: "One-click fulfilment through trusted delivery networks." },
      { title: "Store Builder", body: "Stand up an e-commerce store in minutes, not months." },
    ],
  },
  {
    id: "seed-trading",
    slug: "trading",
    title: "The Trader Room",
    tagline: "Discipline, taught daily.",
    description:
      "A room for price action traders. Daily micro-quizzes, weekly leaderboards, and live ICT sessions. Coming to the ecosystem soon.",
    icon: "trending-up",
    accent: "ember",
    member_count: 0,
    order_index: 3,
    enabled: true,
    emoji: "📈",
    members: 0,
    pillars: [
      { title: "ICT Price Action", body: "Institutional concepts broken into daily, digestible lessons." },
      { title: "Micro-Quizzes", body: "Daily questions that lock in the discipline." },
      { title: "Leaderboards", body: "Weekly standings that keep the room honest." },
    ],
  },
];
