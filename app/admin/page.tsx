"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, ShieldAlert, Trash2, Users } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import * as adminService from "@/services/admin";
import { SimpleHeader } from "@/components/layout/headers";
import { AmbientGlows } from "@/components/layout/effects";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { formatDateTime } from "@/lib/utils";
import type { AdminStats } from "@/types";

export default function AdminPage() {
  const router = useRouter();
  const { user, initializing, isAdmin } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setStats(await adminService.getAdminStats());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initializing) return;
    if (!user) {
      router.replace("/");
      return;
    }
    void refresh();
  }, [initializing, user, router, refresh]);

  if (initializing || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#020203]">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="relative min-h-screen bg-[#020203] text-[var(--color-ink)]">
        <AmbientGlows />
        <SimpleHeader backTo="/dashboard" />
        <main className="relative mx-auto flex max-w-2xl flex-col items-center gap-4 px-4 py-32 text-center">
          <ShieldAlert className="h-10 w-10 text-[#c9a86a]/70" />
          <h1 className="font-display text-3xl font-light text-[#f4f1ea]">Admins only</h1>
          <p className="font-sans text-[13px] font-light text-white/45">
            This console is locked. If you should have access, ask the network owner.
          </p>
        </main>
      </div>
    );
  }

  const cards = stats
    ? [
        ["Users", String(stats.users)],
        ["Waitlist total", String(stats.total)],
        ["Dropshipping", String(stats.dropshipping)],
        ["Freelancing", String(stats.freelancing)],
        ["Trading", String(stats.trading)],
      ]
    : [];

  return (
    <div className="relative min-h-screen bg-[#020203] text-[var(--color-ink)]">
      <AmbientGlows />
      <SimpleHeader
        backTo="/dashboard"
        right={
          <button
            onClick={() => void refresh()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-full glass-soft px-4 py-2 text-[11px] font-light uppercase tracking-[0.22em] text-[var(--color-bone)]/70 transition hover:text-[var(--color-ink)] disabled:opacity-40"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        }
      />
      <main className="relative mx-auto max-w-5xl px-4 pb-24 sm:px-6">
        <div className="pt-10">
          <p className="font-mono text-[10px] uppercase tracking-[0.4em] text-[#c9a86a]/60">Admin console</p>
          <h1 className="mt-3 font-display text-4xl font-light text-[#f4f1ea]">The network, at a glance</h1>
        </div>

        {loading || !stats ? (
          <div className="flex justify-center py-32">
            <Spinner className="h-8 w-8" />
          </div>
        ) : (
          <>
            {/* Stat cards */}
            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {cards.map(([label, value]) => (
                <div key={label} className="glass-soft rounded-2xl p-5">
                  <p className="font-display text-3xl font-light text-[#e6cca0]">{value}</p>
                  <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.25em] text-white/35">{label}</p>
                </div>
              ))}
            </div>

            {/* Members by room */}
            <div className="mt-10">
              <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.35em] text-white/40">Members by room</p>
              <div className="grid gap-4 md:grid-cols-3">
                {(Object.keys(stats.membersByRoom) as (keyof AdminStats["membersByRoom"])[]).map((room) => {
                  const members = stats.membersByRoom[room];
                  return (
                    <div key={room} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
                      <div className="flex items-center justify-between">
                        <p className="font-sans text-[13px] font-medium capitalize text-[#f4f1ea]">{room}</p>
                        <Users className="h-4 w-4 text-[#c9a86a]/60" />
                      </div>
                      <p className="mt-1 font-mono text-[9px] uppercase tracking-widest text-white/35">
                        {members.length} joined
                      </p>
                      {members.length === 0 ? (
                        <p className="mt-3 font-sans text-[11px] text-white/30">Nobody yet.</p>
                      ) : (
                        <div className="mt-3 flex max-h-40 flex-col gap-2 overflow-y-auto">
                          {members.map((m) => (
                            <div key={m.uid} className="rounded-lg bg-white/[0.03] px-3 py-2">
                              <p className="font-sans text-[11px] font-medium text-[#f4f1ea]">@{m.username}</p>
                              <p className="truncate font-sans text-[10px] text-white/35">{m.email}</p>
                              <p className="font-mono text-[8px] tracking-widest text-white/25">{formatDateTime(m.joinedAt)}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Waitlist activity */}
            <div className="mt-10">
              <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.35em] text-white/40">Waitlist activity</p>
              <div className="glass-soft overflow-hidden rounded-2xl">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-white/[0.06] text-[9px] uppercase tracking-[0.2em] text-white/35">
                      <th className="px-5 py-3 font-medium">User</th>
                      <th className="px-5 py-3 font-medium">Room</th>
                      <th className="px-5 py-3 font-medium">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04]">
                    {stats.waitlistActivity.slice(0, 20).map((w) => (
                      <tr key={w.id}>
                        <td className="px-5 py-3">
                          <p className="font-sans text-[12px] font-medium text-[#f4f1ea]">@{w.username}</p>
                          <p className="font-sans text-[10px] text-white/35">{w.email}</p>
                        </td>
                        <td className="px-5 py-3 font-mono text-[10px] uppercase tracking-widest text-[#c9a86a]/80">{w.room}</td>
                        <td className="px-5 py-3 font-mono text-[9px] tracking-widest text-white/35">{formatDateTime(w.joinedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Recent users */}
            <div className="mt-10 pb-8">
              <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.35em] text-white/40">Recent users</p>
              <div className="glass-soft overflow-hidden rounded-2xl">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-white/[0.06] text-[9px] uppercase tracking-[0.2em] text-white/35">
                      <th className="px-5 py-3 font-medium">Handle</th>
                      <th className="px-5 py-3 font-medium">Email</th>
                      <th className="px-5 py-3 font-medium">Joined</th>
                      <th className="px-5 py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04]">
                    {stats.recentUsers.slice(0, 15).map((u) => (
                      <tr key={u.uid}>
                        <td className="px-5 py-3">
                          <p className="font-sans text-[12px] font-medium text-[#f4f1ea]">@{u.username}</p>
                          <p className="font-sans text-[10px] text-white/35">{u.displayName}</p>
                        </td>
                        <td className="px-5 py-3 font-sans text-[11px] text-white/45">{u.email}</td>
                        <td className="px-5 py-3 font-mono text-[9px] tracking-widest text-white/35">{formatDateTime(u.createdAt)}</td>
                        <td className="px-5 py-3 text-right">
                          <button
                            onClick={async () => {
                              if (!window.confirm(`Delete @${u.username}? This cannot be undone.`)) return;
                              try {
                                await adminService.adminDeleteUser(u.uid);
                                toast({ title: "User deleted", description: `@${u.username} removed.` });
                                void refresh();
                              } catch (e) {
                                toast({ title: "Delete failed", description: e instanceof Error ? e.message : "Try again." });
                              }
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 font-mono text-[9px] uppercase tracking-widest text-white/40 transition hover:border-red-400/40 hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
