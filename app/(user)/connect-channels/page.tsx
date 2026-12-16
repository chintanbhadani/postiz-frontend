"use client";

import { useEffect, useState } from "react";
import { integrationsApi } from "../../../lib/api";

interface PlatformItem {
  id: string;
  name: string;
  badge: string;
  color: string;
  authType: "oauth" | "telegram";
  comingSoon?: boolean;
}

const PLATFORMS: PlatformItem[] = [
  // Phase 1 Active Platforms
  { id: "instagram", name: "Instagram", badge: "IG", color: "bg-pink-600", authType: "oauth" },
  { id: "facebook", name: "Facebook", badge: "FB", color: "bg-blue-600", authType: "oauth" },
  { id: "youtube", name: "YouTube", badge: "YT", color: "bg-red-600", authType: "oauth" },
  { id: "twitter", name: "Twitter / X", badge: "X", color: "bg-black", authType: "oauth" },
  { id: "linkedin", name: "LinkedIn", badge: "in", color: "bg-[#0A66C2]", authType: "oauth" },
  { id: "telegram", name: "Telegram", badge: "TG", color: "bg-sky-500", authType: "telegram" },

  // Coming Soon Platforms
  { id: "tiktok", name: "TikTok", badge: "TT", color: "bg-neutral-800", authType: "oauth", comingSoon: true },
  { id: "pinterest", name: "Pinterest", badge: "P", color: "bg-red-700", authType: "oauth", comingSoon: true },
  { id: "reddit", name: "Reddit", badge: "R", color: "bg-orange-600", authType: "oauth", comingSoon: true },
  { id: "bluesky", name: "Bluesky", badge: "BS", color: "bg-sky-600", authType: "oauth", comingSoon: true },
  { id: "threads", name: "Threads", badge: "TH", color: "bg-neutral-900", authType: "oauth", comingSoon: true },
  { id: "discord", name: "Discord", badge: "DC", color: "bg-indigo-600", authType: "oauth", comingSoon: true },
];

export default function ConnectChannelsPage() {
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const [showTelegramForm, setShowTelegramForm] = useState(false);
  const [botToken, setBotToken] = useState("");
  const [chatId, setChatId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    integrationsApi
      .list()
      .then((res) => setIntegrations(res.data || []))
      .catch(() => setError("Failed to load connected channels"))
      .finally(() => setLoading(false));
  }, []);

  const handleConnect = async (platform: PlatformItem) => {
    if (platform.comingSoon) return;
    setError("");
    setSuccess("");

    if (platform.authType === "telegram") {
      setShowTelegramForm(true);
      return;
    }

    setConnectingId(platform.id);
    try {
      const res = await integrationsApi.getAuthUrl(platform.id);
      window.location.href = res.data.url;
    } catch (err: any) {
      setError(err?.response?.data?.message || `Failed to start ${platform.name} OAuth`);
      setConnectingId(null);
    }
  };

  const handleTelegramSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setConnectingId("telegram");
    try {
      await integrationsApi.connect({
        platform: "telegram",
        accessToken: botToken,
        name: "Telegram Bot",
        internalId: chatId,
      });
      const res = await integrationsApi.list();
      setIntegrations(res.data || []);
      setShowTelegramForm(false);
      setBotToken("");
      setChatId("");
      setSuccess("Telegram connected!");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to connect Telegram");
    } finally {
      setConnectingId(null);
    }
  };

  const handleDisconnect = async (id: string) => {
    setError("");
    try {
      await integrationsApi.disconnect(id);
      setIntegrations((prev) => prev.filter((i) => i.id !== id));
    } catch {
      setError("Failed to disconnect channel");
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--primary)]">Social Channels</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Connect your social media accounts to start scheduling posts.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {success && (
        <div className="p-3 rounded-xl bg-green-50 border border-green-200 text-green-700 text-sm">
          {success}
        </div>
      )}

      {/* Telegram Modal */}
      {showTelegramForm && (
        <form
          onSubmit={handleTelegramSubmit}
          className="p-5 rounded-2xl bg-[var(--natural)] border border-[var(--border)] space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-[var(--primary)]">Connect Telegram Bot</h3>
            <button
              type="button"
              onClick={() => setShowTelegramForm(false)}
              className="text-sm text-[var(--text-secondary)] hover:text-[var(--primary)] cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Bot Token (from @BotFather)"
              value={botToken}
              onChange={(e) => setBotToken(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[var(--border)] bg-white text-sm"
            />
            <input
              type="text"
              required
              placeholder="Channel / Chat ID (e.g. @mychannel)"
              value={chatId}
              onChange={(e) => setChatId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[var(--border)] bg-white text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={connectingId === "telegram"}
            className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
          >
            {connectingId === "telegram" ? "Connecting..." : "Save Telegram"}
          </button>
        </form>
      )}

      {/* Platforms Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {PLATFORMS.map((platform) => {
          const connectedCount = integrations.filter((i) => i.platform === platform.id).length;
          return (
            <div
              key={platform.id}
              className={`p-4 rounded-2xl bg-[var(--natural)] border border-[var(--border)] flex items-center justify-between gap-3 ${
                platform.comingSoon ? "opacity-60" : ""
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl ${platform.color} text-white flex items-center justify-center font-bold text-sm shrink-0`}
                >
                  {platform.badge}
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-[var(--primary)] truncate">
                    {platform.name}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {platform.comingSoon
                      ? "Coming Soon"
                      : connectedCount > 0
                      ? `${connectedCount} connected`
                      : "Not connected"}
                  </div>
                </div>
              </div>

              {platform.comingSoon ? (
                <span className="px-2.5 py-1 rounded-lg bg-gray-100 text-gray-500 text-xs font-semibold shrink-0">
                  Soon
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => handleConnect(platform)}
                  disabled={connectingId === platform.id}
                  className="px-3 py-1.5 rounded-xl bg-[var(--secondary)] hover:opacity-90 text-white text-xs font-semibold transition-opacity disabled:opacity-50 cursor-pointer shrink-0"
                >
                  {connectingId === platform.id ? "..." : "Connect"}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Connected Accounts */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
          Connected Accounts
        </h2>

        {loading ? (
          <div className="text-sm text-[var(--text-secondary)]">Loading...</div>
        ) : integrations.length === 0 ? (
          <div className="p-4 rounded-xl border border-dashed border-[var(--border)] text-sm text-[var(--text-secondary)]">
            No channels connected yet.
          </div>
        ) : (
          <div className="space-y-2">
            {integrations.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-[var(--natural)] border border-[var(--border)] flex items-center justify-between"
              >
                <div>
                  <div className="font-medium text-sm text-[var(--primary)]">
                    {item.name || item.platform}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] capitalize">
                    {item.platform}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDisconnect(item.id)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 transition-colors cursor-pointer"
                >
                  Disconnect
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
