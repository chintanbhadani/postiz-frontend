"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Download,
  Grid,
  Search,
  Check,
  ExternalLink,
} from "lucide-react";
import { postsApi, integrationsApi } from "../../../lib/api";

type RangeKey = "7d" | "30d" | "mtd";

export default function AnalyticsPage() {
  const [posts, setPosts] = useState<any[]>([]);
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<RangeKey>("30d");
  const [selectedChannels, setSelectedChannels] = useState<string[]>([]);
  const [channelMenuOpen, setChannelMenuOpen] = useState(false);
  const [channelSearch, setChannelSearch] = useState("");
  const [topMetric, setTopMetric] = useState<"reactions" | "comments">("reactions");

  useEffect(() => {
    Promise.all([
      postsApi.list().then((res) => setPosts(res.data || [])).catch(() => {}),
      integrationsApi
        .list()
        .then((res) => {
          const list = res.data || [];
          setIntegrations(list);
          setSelectedChannels(list.map((i: any) => i.id));
        })
        .catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  const rangeStart = useMemo(() => {
    const now = new Date();
    if (range === "7d") {
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }
    if (range === "mtd") {
      return new Date(now.getFullYear(), now.getMonth(), 1);
    }
    return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  }, [range]);

  const filteredPosts = useMemo(() => {
    return posts.filter((p) => {
      if (p.state !== "PUBLISHED") return false;
      const dt = new Date(p.publishDate || p.createdAt);
      if (dt < rangeStart) return false;
      if (selectedChannels.length > 0 && !selectedChannels.includes(p.integrationId)) {
        return false;
      }
      return true;
    });
  }, [posts, rangeStart, selectedChannels]);

  const filteredChannelList = useMemo(() => {
    const q = channelSearch.trim().toLowerCase();
    if (!q) return integrations;
    return integrations.filter(
      (i) =>
        i.name?.toLowerCase().includes(q) ||
        i.platform?.toLowerCase().includes(q)
    );
  }, [integrations, channelSearch]);

  const toggleChannel = (id: string) => {
    setSelectedChannels((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const handleExportCsv = () => {
    const rows = [
      ["Date", "Platform", "Channel", "Content", "URL"],
      ...filteredPosts.map((p) => [
        new Date(p.publishDate || p.createdAt).toISOString(),
        p.integration?.platform || "",
        p.integration?.name || "",
        `"${(p.content || "").replace(/"/g, '""')}"`,
        p.releaseURL || "",
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `postilio-analytics-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BarChart3 size={18} className="text-[var(--secondary)]" />
          <h1 className="text-lg font-semibold text-[var(--primary)]">Analytics</h1>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[var(--natural)] border border-[var(--border)] hover:border-[var(--secondary)] text-xs font-medium text-[var(--primary)] transition-colors cursor-pointer"
        >
          <Download size={14} />
          Export CSV
        </button>
      </div>

      {/* Filters Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-[var(--natural)] border border-[var(--border)] rounded-xl p-1">
          {[
            { id: "7d" as RangeKey, label: "7 Days" },
            { id: "30d" as RangeKey, label: "30 Days" },
            { id: "mtd" as RangeKey, label: "Month to Date" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setRange(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                range === item.id
                  ? "bg-[var(--secondary-dim)] text-[var(--secondary)] font-semibold"
                  : "text-[var(--text-secondary)] hover:text-[var(--primary)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Searchable Channels Multi-Select */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setChannelMenuOpen((o) => !o)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--natural)] border border-[var(--border)] hover:border-[var(--secondary)] text-xs font-medium text-[var(--primary)] transition-colors cursor-pointer"
          >
            <Grid size={14} />
            <span>
              Channels ({selectedChannels.length}/{integrations.length})
            </span>
            <span className="text-[9px] opacity-60">▼</span>
          </button>

          {channelMenuOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setChannelMenuOpen(false)} />
              <div className="absolute right-0 mt-1.5 w-64 rounded-2xl bg-white border border-[var(--border)] shadow-xl p-2.5 z-40 space-y-2">
                <div className="relative">
                  <Search size={13} className="absolute left-2.5 top-2.5 text-[var(--text-secondary)]" />
                  <input
                    type="text"
                    placeholder="Search channels"
                    value={channelSearch}
                    onChange={(e) => setChannelSearch(e.target.value)}
                    className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-[var(--border)] text-xs outline-none focus:border-[var(--secondary)]"
                  />
                </div>

                <div className="flex items-center justify-between px-1 text-[11px]">
                  <span className="font-semibold text-[var(--text-secondary)]">Channels</span>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedChannels(
                        selectedChannels.length === integrations.length
                          ? []
                          : integrations.map((i) => i.id)
                      )
                    }
                    className="text-[var(--secondary)] font-medium hover:underline cursor-pointer"
                  >
                    {selectedChannels.length === integrations.length ? "Clear all" : "Select all"}
                  </button>
                </div>

                <div className="max-h-48 overflow-y-auto space-y-1">
                  {filteredChannelList.map((int) => {
                    const checked = selectedChannels.includes(int.id);
                    return (
                      <button
                        key={int.id}
                        type="button"
                        onClick={() => toggleChannel(int.id)}
                        className="w-full px-2 py-1.5 rounded-lg hover:bg-slate-50 flex items-center justify-between text-xs text-[var(--primary)] cursor-pointer"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="w-5 h-5 rounded-md bg-[var(--secondary-dim)] text-[var(--secondary)] text-[10px] font-bold flex items-center justify-center shrink-0 uppercase">
                            {int.platform?.[0] || "C"}
                          </span>
                          <span className="truncate">{int.name}</span>
                        </span>
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center ${
                            checked
                              ? "bg-[var(--secondary)] border-[var(--secondary)] text-white"
                              : "border-gray-300"
                          }`}
                        >
                          {checked && <Check size={11} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Summary Card */}
      <div className="p-5 rounded-2xl bg-[var(--natural)] border border-[var(--border)] space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-[var(--primary)]">Summary</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {rangeStart.toLocaleDateString()} – {new Date().toLocaleDateString()}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[
            { label: "Posts", value: filteredPosts.length },
            { label: "Selected Channels", value: selectedChannels.length },
            { label: "Reactions", value: 0 },
            { label: "Eng. Rate", value: "0%" },
            { label: "Shares", value: 0 },
            { label: "Reach", value: 0 },
          ].map((stat) => (
            <div
              key={stat.label}
              className="p-4 rounded-xl bg-[var(--main-background)] border border-[var(--border)]"
            >
              <div className="text-xs text-[var(--text-secondary)]">{stat.label}</div>
              <div className="text-2xl font-bold text-[var(--primary)] mt-1">{stat.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Top 5 Posts */}
      <div className="p-5 rounded-2xl bg-[var(--natural)] border border-[var(--border)] space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[var(--primary)]">Top 5 Posts</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {rangeStart.toLocaleDateString()} – {new Date().toLocaleDateString()}
            </p>
          </div>

          <div className="flex items-center gap-1 bg-[var(--main-background)] border border-[var(--border)] rounded-lg p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setTopMetric("reactions")}
              className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                topMetric === "reactions"
                  ? "bg-[var(--secondary-dim)] text-[var(--secondary)]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              Reactions
            </button>
            <button
              type="button"
              onClick={() => setTopMetric("comments")}
              className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                topMetric === "comments"
                  ? "bg-[var(--secondary-dim)] text-[var(--secondary)]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              Comments
            </button>
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-xs text-[var(--text-secondary)]">Loading...</div>
        ) : filteredPosts.length === 0 ? (
          <div className="py-12 rounded-xl bg-[var(--main-background)] border border-[var(--border)] text-center text-xs text-[var(--text-secondary)]">
            No posts found in this date range. Try another date range.
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredPosts.slice(0, 5).map((post) => (
              <div
                key={post.id}
                className="p-3.5 rounded-xl bg-[var(--main-background)] border border-[var(--border)] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[var(--primary)] truncate">
                    {post.content || "Media post"}
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-0.5 capitalize">
                    {post.integration?.platform || "social"} · {post.integration?.name} ·{" "}
                    {new Date(post.publishDate || post.createdAt).toLocaleDateString()}
                  </div>
                </div>
                {post.releaseURL && (
                  <a
                    href={post.releaseURL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border)] bg-white text-xs font-medium text-[var(--primary)] shrink-0"
                  >
                    <ExternalLink size={12} /> View
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
