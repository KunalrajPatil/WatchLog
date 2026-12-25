"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Copy,
  KeyRound,
  Loader2,
  Plus,
  Users,
  X,
} from "lucide-react";
import { AvatarBadge } from "./Badges";
import { cn, GROUP_THEMES } from "@/lib/utils";

export interface GroupSummary {
  id: string;
  name: string;
  description: string;
  inviteCode: string;
  themeColor: string;
  myRole: string;
  memberCount: number;
  totalLogs: number;
  members: {
    id: string;
    name: string;
    username: string;
    avatarColor: string;
  }[];
}

export function GroupsClient({ initialGroups }: { initialGroups: GroupSummary[] }) {
  const router = useRouter();
  const [groups, setGroups] = useState(initialGroups);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [themeColor, setThemeColor] = useState(GROUP_THEMES[0].value);
  const [inviteCode, setInviteCode] = useState("");
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function refreshGroups() {
    const res = await fetch("/api/groups");
    if (res.ok) {
      const data = await res.json();
      setGroups(data.groups ?? []);
    }
    router.refresh();
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      const res = await fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description, themeColor }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not create club.");
        return;
      }
      setShowCreate(false);
      setName("");
      setDescription("");
      await refreshGroups();
      router.push(`/groups/${data.group.id}`);
    } finally {
      setCreating(false);
    }
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setJoining(true);
    try {
      const res = await fetch("/api/groups/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteCode: inviteCode.trim().toUpperCase() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not join group.");
        return;
      }
      setInviteCode("");
      await refreshGroups();
      router.push(`/groups/${data.group.id}`);
    } finally {
      setJoining(false);
    }
  }

  function copyCode(groupId: string, code: string) {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedId(groupId);
    setTimeout(() => setCopiedId(null), 1800);
  }

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#E5A93C]">
            Shared Screening Rooms
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#F3F1EA]">
            Friend Clubs
          </h1>
          <p className="mt-1 text-sm text-[#9A968C]">
            Create a private circle with your friends to browse everyone&apos;s movie & series logs in one feed.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 self-start rounded-full bg-[#E5A93C] px-5 py-2.5 text-sm font-semibold text-[#0A0A0D] transition hover:bg-[#F2C263]"
        >
          <Plus className="h-4 w-4" /> Create Club
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-[#C84B52]/40 bg-[#C84B52]/12 px-4 py-3 text-sm text-[#F2A0A5]">
          {error}
        </div>
      )}

      {/* Join by Invite Code */}
      <form
        onSubmit={handleJoin}
        className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#131318] p-5 sm:flex-row sm:items-center"
      >
        <div className="flex items-center gap-2.5 sm:min-w-[210px]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5A93C]/30 bg-[#E5A93C]/12 text-[#E5A93C]">
            <KeyRound className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-medium text-[#F3F1EA]">Join with invite code</p>
            <p className="text-[11px] text-[#8F8B82]">Demo club code: REEL2026</p>
          </div>
        </div>
        <div className="flex flex-1 gap-2">
          <input
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
            placeholder="REEL2026"
            className="flex-1 rounded-xl border border-white/12 bg-[#0D0D12] px-4 py-2 font-mono text-sm uppercase tracking-widest text-[#F3F1EA] placeholder:text-[#5F5C55] focus:border-[#E5A93C]/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={joining || inviteCode.trim().length < 4}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2 text-sm font-medium text-[#F3F1EA] transition hover:border-[#E5A93C]/50 hover:text-[#F2C263] disabled:opacity-50"
          >
            {joining ? <Loader2 className="h-4 w-4 animate-spin" /> : "Join"}
          </button>
        </div>
      </form>

      {/* Group Cards */}
      {groups.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#111116] p-12 text-center space-y-3">
          <Users className="mx-auto h-8 w-8 text-[#8F8B82]" />
          <p className="font-serif text-2xl text-[#F3F1EA]">No friend clubs yet</p>
          <p className="text-sm text-[#8F8B82]">
            Create a club for your group chat, or join the demo{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-xs text-[#F2C263]">
              REEL2026
            </code>{" "}
            club above.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {groups.map((g) => (
            <div
              key={g.id}
              className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#131318] p-6 transition hover:border-white/20 space-y-5"
            >
              <div
                className="pointer-events-none absolute -right-14 -top-14 h-40 w-40 rounded-full opacity-20 blur-3xl"
                style={{ backgroundColor: g.themeColor }}
              />
              <div className="relative z-10 flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: g.themeColor }}
                    />
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#9A968C]">
                      {g.myRole}
                    </span>
                  </div>
                  <Link
                    href={`/groups/${g.id}`}
                    className="block font-serif text-3xl text-[#F3F1EA] hover:text-[#F2C263] transition"
                  >
                    {g.name}
                  </Link>
                  {g.description && (
                    <p className="text-sm text-[#9A968C] line-clamp-2">{g.description}</p>
                  )}
                </div>
              </div>

              <div className="relative z-10 flex items-center justify-between gap-4 border-t border-white/[0.08] pt-4">
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-2">
                    {g.members.slice(0, 5).map((m) => (
                      <AvatarBadge
                        key={m.id}
                        name={m.name}
                        color={m.avatarColor}
                        size="xs"
                        className="ring-2 ring-[#131318]"
                      />
                    ))}
                  </div>
                  <div className="text-xs text-[#9A968C]">
                    <span className="text-[#F3F1EA] font-medium">{g.memberCount}</span>{" "}
                    member{g.memberCount === 1 ? "" : "s"} ·{" "}
                    <span className="text-[#F3F1EA] font-medium">{g.totalLogs}</span> logs
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => copyCode(g.id, g.inviteCode)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0D0D12] px-2.5 py-1 font-mono text-[11px] tracking-wider text-[#F2C263] hover:border-[#E5A93C]/40"
                >
                  {copiedId === g.id ? (
                    <>
                      <Check className="h-3 w-3 text-[#4E8C7D]" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> {g.inviteCode}
                    </>
                  )}
                </button>
              </div>

              <Link
                href={`/groups/${g.id}`}
                className="relative z-10 inline-flex items-center gap-1.5 text-sm font-medium text-[#F3F1EA] group-hover:text-[#F2C263] transition"
              >
                Open Shared Log <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
      )}

      {/* Create Club Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/12 bg-[#131318] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl text-[#F3F1EA]">Create a Friend Club</h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="text-[#8F8B82] hover:text-[#F3F1EA]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <label className="block space-y-1">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#9A968C]">
                  Club Name
                </span>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Sunday Double Feature"
                  className="w-full rounded-lg border border-white/12 bg-[#0D0D12] px-3.5 py-2.5 text-sm text-[#F3F1EA] focus:border-[#E5A93C]/60 focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#9A968C]">
                  Description (optional)
                </span>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What are we watching together this year?"
                  className="w-full rounded-lg border border-white/12 bg-[#0D0D12] px-3.5 py-2 text-sm text-[#F3F1EA] focus:border-[#E5A93C]/60 focus:outline-none"
                />
              </label>

              <div className="space-y-1.5">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#9A968C]">
                  Marquee Accent
                </span>
                <div className="flex items-center gap-2.5">
                  {GROUP_THEMES.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setThemeColor(t.value)}
                      title={t.name}
                      className={cn(
                        "h-8 w-8 rounded-full border-2 transition",
                        themeColor === t.value
                          ? "scale-110 border-[#F3F1EA]"
                          : "border-transparent opacity-70 hover:opacity-100"
                      )}
                      style={{ backgroundColor: t.value }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-lg border border-white/12 px-4 py-2 text-xs text-[#A7A298]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#E5A93C] px-4 py-2 text-xs font-semibold text-[#0A0A0D] hover:bg-[#F2C263] disabled:opacity-60"
                >
                  {creating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Create & Get Invite Code
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
