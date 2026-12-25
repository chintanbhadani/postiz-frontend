"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar as CalendarIcon,
  List as ListIcon,
  Plus,
  Clock,
  CheckCircle2,
  AlertCircle,
  Trash2,
  ExternalLink,
  Grid,
  Check,
} from "lucide-react";
import { postsApi, integrationsApi } from "../../../lib/api";

type TabType = "queue" | "drafts" | "approvals" | "sent";

export default function PublishPage() {
  const [posts, setPosts] = useState<any[]>([]);
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>("queue");
  const [viewMode, setViewMode] = useState<"list" | "calendar">("list");
  const [selectedChannel, setSelectedChannel] = useState<string>("all");
  const [channelMenuOpen, setChannelMenuOpen] = useState(false);

  const loadData = () => {
    setLoading(true);
    Promise.all([
      postsApi.list().then((res) => setPosts(res.data || [])).catch(() => {}),
      integrationsApi.list().then((res) => setIntegrations(res.data || [])).catch(() => {}),
    ]).finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredByChannel = useMemo(() => {
    if (selectedChannel === "all") return posts;
    return posts.filter((p) => p.integrationId === selectedChannel);
  }, [posts, selectedChannel]);

  const counts = useMemo(() => {
    return {
      queue: filteredByChannel.filter((p) => p.state === "QUEUE").length,
      drafts: filteredByChannel.filter((p) => p.state === "DRAFT").length,
      approvals: filteredByChannel.filter((p) => p.state === "APPROVAL").length,
      sent: filteredByChannel.filter((p) => p.state === "PUBLISHED" || p.state === "ERROR").length,
    };
  }, [filteredByChannel]);

  const visiblePosts = useMemo(() => {
    switch (activeTab) {
      case "queue":
        return filteredByChannel.filter((p) => p.state === "QUEUE");
      case "drafts":
        return filteredByChannel.filter((p) => p.state === "DRAFT");
      case "approvals":
        return filteredByChannel.filter((p) => p.state === "APPROVAL");
      case "sent":
        return filteredByChannel.filter((p) => p.state === "PUBLISHED" || p.state === "ERROR");
    }
  }, [filteredByChannel, activeTab]);

  const groupedPosts = useMemo(() => {
    const groups: { dateLabel: string; items: any[] }[] = [];
    for (const post of visiblePosts) {
      const dt = new Date(post.publishDate || post.createdAt);
      const dateLabel = dt.toLocaleDateString("en-US", {
        weekday: "long",
        day: "numeric",
        month: "long",
      });
      const existing = groups.find((g) => g.dateLabel === dateLabel);
      if (existing) {
        existing.items.push(post);
      } else {
        groups.push({ dateLabel, items: [post] });
      }
    }
    return groups;
  }, [visiblePosts]);
  const handleDelete = async (id: string) => {
    try {
      await postsApi.delete(id);
      setPosts((prev) => prev.filter((p) => p.id !== id));
    } catch {
      // ignore
    }
  };

  const tabs: { id: TabType; label: string; count: number }[] = [
    { id: "queue", label: "Queue", count: counts.queue },
    { id: "drafts", label: "Drafts", count: counts.drafts },
    { id: "approvals", label: "Approvals", count: counts.approvals },
    { id: "sent", label: "Sent", count: counts.sent },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[var(--primary)]">Publish</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Manage your queued, draft, approval, and sent posts.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* View Toggle */}
          <div className="flex items-center bg-[var(--natural)] border border-[var(--border)] rounded-full p-1">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full transition-colors cursor-pointer ${
                viewMode === "list"
                  ? "bg-[var(--secondary-dim)] text-[var(--secondary)] font-semibold"
                  : "text-[var(--text-secondary)] hover:text-[var(--primary)]"
              }`}
            >
              <ListIcon size={14} />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode("calendar")}
              className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full transition-colors cursor-pointer ${
                viewMode === "calendar"
                  ? "bg-[var(--secondary-dim)] text-[var(--secondary)] font-semibold"
                  : "text-[var(--text-secondary)] hover:text-[var(--primary)]"
              }`}
            >
              <CalendarIcon size={14} />
              Calendar
            </button>
          </div>

          <Link
            href="/create"
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--secondary)] hover:opacity-90 text-white text-xs font-semibold transition-opacity"
          >
            <Plus size={14} />
            New Post
          </Link>
        </div>
      </div>

      {/* Tabs + Channel Filter */}
      <div className="border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3">
        <div className="flex gap-6">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 pb-3 -mb-3 text-sm transition-all border-b-2 cursor-pointer ${
                activeTab === tab.id
                  ? "font-semibold text-[var(--primary)] border-[var(--primary)]"
                  : "font-medium text-[var(--text-secondary)] border-transparent hover:text-[var(--primary)]"
              }`}
            >
              <span>{tab.label}</span>
              <span className="px-1.5 py-0.5 bg-[var(--natural)] text-[var(--text-secondary)] text-[10px] font-semibold rounded border border-[var(--border)]">
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Custom Channel Dropdown */}
        <div className="relative self-end sm:self-auto">
          <button
            type="button"
            onClick={() => setChannelMenuOpen((o) => !o)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-transparent hover:border-[var(--border)] hover:bg-[var(--natural)] text-sm font-medium text-[var(--primary)] hover:text-[var(--secondary)] transition-colors cursor-pointer"
          >
            <Grid size={15} />
            <span className="max-w-[140px] truncate">
              {selectedChannel === "all"
                ? "All Channels"
                : integrations.find((i) => i.id === selectedChannel)?.name || "All Channels"}
            </span>
            <span className="text-[9px] opacity-60">▼</span>
          </button>

          {channelMenuOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setChannelMenuOpen(false)} />
              <div className="absolute right-0 mt-1.5 w-56 rounded-2xl bg-white border border-[var(--border)] shadow-xl py-1.5 z-40">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedChannel("all");
                    setChannelMenuOpen(false);
                  }}
                  className={`w-full px-3 py-2 text-left text-sm flex items-center justify-between transition-colors cursor-pointer ${
                    selectedChannel === "all"
                      ? "bg-[var(--secondary-dim)] text-[var(--secondary)] font-semibold"
                      : "text-[var(--primary)] hover:bg-slate-50 font-medium"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Grid size={14} />
                    All Channels
                  </span>
                  {selectedChannel === "all" && <Check size={14} />}
                </button>
                {integrations.length > 0 && <div className="my-1 border-t border-[var(--border)]" />}
                {integrations.map((int) => {
                  const isSelected = selectedChannel === int.id;
                  return (
                    <button
                      key={int.id}
                      type="button"
                      onClick={() => {
                        setSelectedChannel(int.id);
                        setChannelMenuOpen(false);
                      }}
                      className={`w-full px-3 py-2 text-left text-sm flex items-center justify-between transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-[var(--secondary-dim)] text-[var(--secondary)] font-semibold"
                          : "text-[var(--primary)] hover:bg-slate-50 font-medium"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="w-5 h-5 rounded-md bg-[var(--secondary-dim)] text-[var(--secondary)] text-[10px] font-bold flex items-center justify-center shrink-0 uppercase">
                          {int.platform?.[0] || "C"}
                        </span>
                        <span className="truncate">{int.name}</span>
                      </span>
                      {isSelected && <Check size={14} className="shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="py-12 text-center text-sm text-[var(--text-secondary)]">Loading posts...</div>
      ) : visiblePosts.length === 0 ? (
        <div className="py-14 rounded-2xl bg-[var(--natural)] border border-[var(--border)] text-center space-y-2">
          <p className="text-sm font-medium text-[var(--primary)]">
            No posts in {activeTab}.
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            Create a new post to schedule or publish to your connected channels.
          </p>
          <div className="pt-2">
            <Link
              href="/create"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--secondary)] text-white text-xs font-semibold hover:opacity-90"
            >
              <Plus size={14} /> Create Post
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedPosts.map((group) => (
            <div key={group.dateLabel} className="space-y-3">
              <h3 className="text-sm font-semibold text-[var(--primary)]">{group.dateLabel}</h3>

              <div className="space-y-4">
                {group.items.map((post) => {
                  const isError = post.state === "ERROR";
                  const isPublished = post.state === "PUBLISHED";
                  const dt = new Date(post.publishDate || post.createdAt);
                  const timeStr = dt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
                  const mediaList: string[] = Array.isArray(post.images)
                    ? post.images
                    : Array.isArray(post.media)
                    ? post.media
                    : [];

                  return (
                    <div key={post.id} className="flex flex-col sm:flex-row gap-4 items-start">
                      {/* Left Time Column */}
                      <div className="w-20 shrink-0 pt-1">
                        <div className="text-xs font-semibold text-[var(--primary)]">{timeStr}</div>
                        <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">Custom</div>
                      </div>

                      {/* Right Post Card */}
                      <div className="flex-1 w-full rounded-2xl bg-[var(--natural)] border border-[var(--border)] overflow-hidden">
                        <div className="p-4 flex justify-between gap-4">
                          <div className="space-y-2.5 min-w-0 flex-1">
                            {/* Channel Header */}
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-full bg-[var(--secondary-dim)] text-[var(--secondary)] text-xs font-bold flex items-center justify-center shrink-0 uppercase">
                                {post.integration?.platform?.[0] || "P"}
                              </div>
                              <span className="text-xs font-semibold text-[var(--primary)] truncate">
                                {post.integration?.name || "Channel"}
                              </span>
                            </div>

                            {/* Post Content */}
                            <p className="text-sm text-[var(--primary)] whitespace-pre-wrap break-words">
                              {post.content || "Media post"}
                            </p>

                            {isError && post.error && (
                              <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                                <span className="break-all">{post.error}</span>
                              </div>
                            )}
                          </div>

                          {/* Media Thumbnails */}
                          {mediaList.length > 0 && (
                            <div className="flex gap-2 shrink-0">
                              {mediaList.slice(0, 2).map((src, idx) => (
                                <img
                                  key={idx}
                                  src={src}
                                  alt="Post media"
                                  className="w-24 h-24 rounded-xl object-cover border border-[var(--border)]"
                                />
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Metrics Row */}
                        <div className="px-4 py-2.5 border-t border-[var(--border)] grid grid-cols-3 sm:grid-cols-6 gap-2 text-[11px] text-[var(--text-secondary)]">
                          <div>
                            <div>Reactions</div>
                            <div className="font-semibold text-[var(--primary)]">0</div>
                          </div>
                          <div>
                            <div>Comments</div>
                            <div className="font-semibold text-[var(--primary)]">0</div>
                          </div>
                          <div>
                            <div>Eng. Rate</div>
                            <div className="font-semibold text-[var(--primary)]">-</div>
                          </div>
                          <div>
                            <div>Views</div>
                            <div className="font-semibold text-[var(--primary)]">0</div>
                          </div>
                          <div>
                            <div>Shares</div>
                            <div className="font-semibold text-[var(--primary)]">0</div>
                          </div>
                          <div>
                            <div>Saves</div>
                            <div className="font-semibold text-[var(--primary)]">0</div>
                          </div>
                        </div>

                        {/* Footer Row */}
                        <div className="px-4 py-2.5 border-t border-[var(--border)] bg-[var(--main-background)]/50 flex items-center justify-between gap-3">
                          <div className="text-xs text-[var(--text-secondary)] capitalize flex items-center gap-2">
                            <span>Published via {post.integration?.platform || "social"}</span>
                            {isPublished && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[11px] font-medium">
                                <CheckCircle2 size={11} /> Sent
                              </span>
                            )}
                            {isError && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-50 text-red-700 text-[11px] font-medium">
                                <AlertCircle size={11} /> Failed
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            {post.releaseURL && (
                              <a
                                href={post.releaseURL}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[var(--border)] bg-white hover:bg-slate-50 text-xs font-medium text-[var(--primary)]"
                              >
                                <ExternalLink size={12} /> Go to Live Post
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDelete(post.id)}
                              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                              title="Delete post"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
