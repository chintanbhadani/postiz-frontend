"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Flame,
  Target,
  Share2,
  BarChart3,
  Plus,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Clock,
} from "lucide-react";
import { postsApi, integrationsApi } from "../../../lib/api";
import { useAuth } from "../../../context/auth.context";

export default function DashboardPage() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<any[]>([]);
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      postsApi.list().then((res) => setPosts(res.data || [])).catch(() => {}),
      integrationsApi.list().then((res) => setIntegrations(res.data || [])).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  }, []);

  const todayFormatted = useMemo(() => {
    return new Date().toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }, []);

  const stats = useMemo(() => {
    const now = Date.now();
    const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;

    const queued = posts.filter((p) => p.state === "QUEUE");
    const sent = posts.filter((p) => p.state === "PUBLISHED" || p.state === "ERROR");
    const publishedLast7Days = posts.filter(
      (p) =>
        p.state === "PUBLISHED" &&
        new Date(p.publishDate || p.createdAt).getTime() >= sevenDaysAgo
    );

    const weeklyGoal = 5;
    const goalPercent = Math.min(100, Math.round((publishedLast7Days.length / weeklyGoal) * 100));
    const weekStreak = publishedLast7Days.length > 0 ? 1 : 0;

    return {
      queued,
      sent,
      publishedLast7DaysCount: publishedLast7Days.length,
      goalPercent,
      weekStreak,
    };
  }, [posts]);

  const upcomingDays = useMemo(() => {
    return [0, 1, 2].map((offset) => {
      const d = new Date();
      d.setDate(d.getDate() + offset);
      return d.toLocaleDateString("en-US", {
        weekday: "long",
        day: "numeric",
        month: "short",
      });
    });
  }, []);

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Greeting Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[var(--primary)]">
            {greeting}, {user?.name || "there"}!
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">{todayFormatted}</p>
        </div>
      </div>

      {/* Top 3 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-[var(--natural)] border border-[var(--border)] flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Flame size={20} />
          </div>
          <div>
            <div className="text-xl font-bold text-[var(--primary)]">{stats.weekStreak}</div>
            <div className="text-xs text-[var(--text-secondary)]">Week Streak</div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--natural)] border border-[var(--border)] flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Target size={20} />
          </div>
          <div>
            <div className="text-xl font-bold text-[var(--primary)]">{stats.goalPercent}%</div>
            <div className="text-xs text-[var(--text-secondary)]">Weekly Posting Goal</div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--natural)] border border-[var(--border)] flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[var(--secondary-dim)] text-[var(--secondary)] flex items-center justify-center shrink-0">
            <Share2 size={20} />
          </div>
          <div>
            <div className="text-xl font-bold text-[var(--primary)]">{integrations.length}</div>
            <div className="text-xs text-[var(--text-secondary)]">Connected Channels</div>
          </div>
        </div>
      </div>

      {/* Weekly Pulse */}
      <div className="p-5 rounded-2xl bg-[var(--natural)] border border-[var(--border)] space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 size={16} className="text-[var(--text-secondary)]" />
            <span className="text-sm font-semibold text-[var(--primary)]">Weekly Pulse</span>
            <span className="text-xs text-[var(--text-secondary)]">· Last 7 days</span>
          </div>
          <Link
            href="/analytics"
            className="text-xs font-medium text-[var(--secondary)] hover:underline flex items-center gap-1"
          >
            Go to Analytics <ArrowRight size={13} />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-xl bg-[var(--main-background)] border border-[var(--border)]">
            <div className="text-2xl font-bold text-[var(--primary)]">
              {stats.publishedLast7DaysCount}
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5">Posts Published</div>
          </div>
          <div className="p-4 rounded-xl bg-[var(--main-background)] border border-[var(--border)]">
            <div className="text-2xl font-bold text-[var(--primary)]">{stats.queued.length}</div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5">Scheduled in Queue</div>
          </div>
          <div className="p-4 rounded-xl bg-[var(--main-background)] border border-[var(--border)]">
            <div className="text-2xl font-bold text-[var(--primary)]">{stats.sent.length}</div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5">Total Sent</div>
          </div>
        </div>
      </div>

      {/* Bottom 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Up Next */}
        <div className="p-5 rounded-2xl bg-[var(--natural)] border border-[var(--border)] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar size={16} className="text-[var(--text-secondary)]" />
              <h2 className="text-sm font-semibold text-[var(--primary)]">Up Next</h2>
            </div>
            <Link
              href="/publish"
              className="text-xs font-medium text-[var(--secondary)] hover:underline flex items-center gap-1"
            >
              View All <ArrowRight size={13} />
            </Link>
          </div>

          {loading ? (
            <div className="text-xs text-[var(--text-secondary)] py-6 text-center">Loading...</div>
          ) : stats.queued.length > 0 ? (
            <div className="space-y-2.5">
              {stats.queued.slice(0, 3).map((post) => (
                <div
                  key={post.id}
                  className="p-3 rounded-xl bg-[var(--main-background)] border border-[var(--border)] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[var(--primary)] truncate">
                      {post.content || "Scheduled post"}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] flex items-center gap-1 mt-0.5">
                      <Clock size={11} />
                      {new Date(post.publishDate).toLocaleString()}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-[var(--secondary-dim)] text-[var(--secondary)] text-[11px] font-medium capitalize shrink-0">
                    {post.integration?.platform || "post"}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingDays.map((dayLabel) => (
                <div key={dayLabel} className="space-y-1.5">
                  <div className="text-xs font-medium text-[var(--text-secondary)]">{dayLabel}</div>
                  <Link
                    href="/create"
                    className="w-full py-2.5 px-3 rounded-xl border border-dashed border-[var(--border)] hover:border-[var(--secondary)] hover:bg-[var(--secondary-dim)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--secondary)] flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Plus size={14} />
                    Create Post
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="p-5 rounded-2xl bg-[var(--natural)] border border-[var(--border)] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-[var(--text-secondary)]" />
              <h2 className="text-sm font-semibold text-[var(--primary)]">Recent Activity</h2>
            </div>
            <Link
              href="/publish"
              className="text-xs font-medium text-[var(--secondary)] hover:underline flex items-center gap-1"
            >
              View All <ArrowRight size={13} />
            </Link>
          </div>

          {loading ? (
            <div className="text-xs text-[var(--text-secondary)] py-6 text-center">Loading...</div>
          ) : stats.sent.length === 0 ? (
            <div className="py-12 rounded-xl bg-[var(--main-background)] border border-[var(--border)] text-center space-y-1">
              <p className="text-xs font-medium text-[var(--primary)]">No published posts yet.</p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Your latest published posts will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {stats.sent.slice(0, 4).map((post) => {
                const isError = post.state === "ERROR";
                return (
                  <div
                    key={post.id}
                    className="p-3 rounded-xl bg-[var(--main-background)] border border-[var(--border)] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[var(--primary)] truncate">
                        {post.content || "Media post"}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] mt-0.5 capitalize">
                        {post.integration?.platform || "social"} ·{" "}
                        {new Date(post.publishDate || post.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    {isError ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-50 text-red-600 text-[11px] font-medium shrink-0">
                        <AlertCircle size={11} /> Failed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-600 text-[11px] font-medium shrink-0">
                        <CheckCircle2 size={11} /> Sent
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
