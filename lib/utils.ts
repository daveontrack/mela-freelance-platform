import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Currency, Profile } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function timeAgo(value?: string): string {
  if (!value) return "";
  const seconds = Math.floor((Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(value).toLocaleDateString();
}

export function formatDate(value?: string): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(value?: string): string {
  if (!value) return "—";
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export function formatMoney(amount: number, currency: Currency = "ETB"): string {
  const symbol = currency === "ETB" ? "Br" : "$";
  const locale = currency === "ETB" ? "en-ET" : "en-US";
  return `${symbol}${amount.toLocaleString(locale, { maximumFractionDigits: 2 })}`;
}

export function formatNumber(n: number): string {
  return (n ?? 0).toLocaleString();
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function computeScore(profile: Pick<Profile, "hubs" | "followers" | "createdAt">): number {
  const base = 50;
  const hubPoints = (profile.hubs?.length ?? 0) * 20;
  const followerPoints = (profile.followers?.length ?? 0) * 5;
  return base + hubPoints + followerPoints;
}

export function emailToGravatarLike(email?: string | null): string {
  if (!email) return "👋";
  const trimmed = email.trim().toLowerCase();
  const initials = trimmed
    .split(/[^a-z0-9]/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return initials || "O";
}

export function isValidUsername(value: string): boolean {
  return /^[a-zA-Z0-9._]{3,24}$/.test(value);
}

export function initials(name?: string | null): string {
  if (!name) return "O";
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
