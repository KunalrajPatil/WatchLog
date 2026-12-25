"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Copy,
  Film,
  LogOut,
  Sparkles,
  Tv,
  Users,
} from "lucide-react";
import { CinemaPoster } from "./CinemaPoster";
import { AvatarBadge, RatingPill, StatusBadge } from "./Badges";
import { SpoilerText } from "./SpoilerText";
import { cn, formatDateShort, mediaHref } from "@/lib/utils";

interface GroupMemberStat {
  id: string;
  name: string;
  username: string;
  avatarColor: string;
  role: string;
  moviesWatched: number;
  episodesWatched: number;
  avgRating: number | null;
}

interface GroupFeedEntry {
  id: string;
  mediaId: string;
  status: string;
  rating: number | null;
  review: string | null;
  isSpoiler: boolean;
  watchedAt: string;
  episodeCount: number;
  author: {
    id: string;
    name: string;
    username: string;
    avatarColor: string;
  };
  media: {
    id: string;
    title: string;
    mediaType: "movie" | "tv";
    releaseYear: number | null;
    directorOrCreator: string;
    posterUrl: string | null;
    accentColor: string;
    totalEpisodes: number | null;
    genres: string[];
  };
}

export function GroupDetailClient({
  group,
  members,
  feed,
  stats,
}: {
  group: {
    id: string;
    name: string;
    description: string;
    inviteCode: string;
    themeColor: string;
    myRole: string;
  };
  members: GroupMemberStat[];
  feed: GroupFeedEntry[];
  stats: {
    totalMovies: number;
    totalSeriesEntries: number;
    totalEpisodes: number;
    uniqueTitles: number;
  };
}) {
  const router = useRouter();
  const [selectedMember, setSelectedMember] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<"all" | "movie" | "tv">("all");
  const [copied, setCopied] = useState(false);

  const filteredFeed = useMemo(() => {
    return feed.filter((item) => {
      if (selectedMember !== "all" && item.author.id !== selectedMember) return false;
      if (typeFilter !== "all" && item.media.mediaType !== typeFilter) return false;
      return true;
    });
  }, [feed, selectedMember, typeFilter]);

  function copyInvite() {
    navigator.clipboard?.writeText(group.inviteCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function handleLeaveOrDelete() {
    const label =
      group.myRole === "owner"
        ? `Delete "${group.name}" for all members?`
        : `Leave "${group.name}"?`;
    if (!window.confirm(label)) return;
    const res = await fetch(`/api/groups/${group.id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/groups");
      router.refresh();
    }
  }

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/groups"
          className="inline-flex items-center gap-1.5 text-sm text-[#A7A298] hover:text-[#F3F1EA]"
        >
          <ArrowLeft className="h-4 w-4" /> All Friend Clubs
        </Link>

        <button
          type="button"
          onClick={handleLeaveOrDelete}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-[#9A968C] hover:border-[#C84B52]/40 hover:text-[#F29CA1]"
        >
          <LogOut className="h-3.5 w-3.5" />
          {group.myRole === "owner" ? "Delete Club" : "Leave Club"}
        </button>
      </div>

      {/* Marquee Header */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#111116] p-7 sm:p-9 shadow-2xl">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-25 blur-3xl"
          style={{ backgroundColor: group.themeColor }}
        />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.22em] text-[#F2C263]">
              <Users className="h-3.5 w-3.5" />
              Private Screening Club · {members.length} member{members.length === 1 ? "" : "s"}
            </div>
            <h1 className="font-serif text-4xl sm:text-5xl text-[#F3F1EA]">
              {group.name}
            </h1>
            {group.description && (
              <p className="text-sm sm:text-base text-[#A7A298]">{group.description}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={copyInvite}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0D0D12] px-4 py-2 font-mono text-xs tracking-widest text-[#F2C263] hover:border-[#E5A93C]/50"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#4E8C7D]" /> Code Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> INVITE: {group.inviteCode}
                </>
              )}
            </button>
            <Link
              href={`/wrapped?scope=group&groupId=${group.id}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#E5A93C] px-4 py-2 text-xs font-semibold text-[#0A0A0D] hover:bg-[#F2C263]"
            >
              <Sparkles className="h-3.5 w-3.5" /> Club Wrapped
            </Link>
          </div>
        </div>

        <div className="relative z-10 mt-7 grid grid-cols-2 gap-3 border-t border-white/[0.08] pt-5 sm:grid-cols-4">
          <MiniStat label="Unique Titles" value={String(stats.uniqueTitles)} />
          <MiniStat label="Movies Watched" value={String(stats.totalMovies)} />
          <MiniStat label="Series Tracked" value={String(stats.totalSeriesEntries)} />
          <MiniStat label="Episodes Logged" value={String(stats.totalEpisodes)} />
        </div>
      </section>

      {/* Member Shelf */}
      <section className="space-y-3">
        <h2 className="text-xs font-mono uppercase tracking-[0.22em] text-[#9A968C]">
          Club Members
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() =>
                setSelectedMember((prev) => (prev === m.id ? "all" : m.id))
              }
              className={cn(
                "flex items-center justify-between gap-3 rounded-2xl border p-4 text-left transition",
                selectedMember === m.id
                  ? "border-[#E5A93C]/60 bg-[#E5A93C]/10"
                  : "border-white/[0.08] bg-[#131318] hover:border-white/20"
              )}
            >
              <div className="flex items-center gap-3 min-w-0">
                <AvatarBadge name={m.name} color={m.avatarColor} size="md" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#F3F1EA]">{m.name}</p>
                  <p className="truncate text-xs text-[#8F8B82]">@{m.username}</p>
                </div>
              </div>
              <div className="shrink-0 text-right font-mono text-[11px] text-[#A7A298] space-y-0.5">
                <p>
                  <span className="text-[#F3F1EA]">{m.moviesWatched}</span> films ·{" "}
                  <span className="text-[#F3F1EA]">{m.episodesWatched}</span> eps
                </p>
                <p className="text-[#F2C263]">
                  {m.avgRating !== null ? `avg ${m.avgRating}/10` : "no ratings"}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Shared Log Feed */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-3xl text-[#F3F1EA]">
              Combined Watch Log
            </h2>
            {selectedMember !== "all" && (
              <button
                type="button"
                onClick={() => setSelectedMember("all")}
                className="text-xs text-[#F2C263] hover:underline"
              >
                Showing one member · Clear filter
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-[#131318] p-1 text-xs">
            {[
              { id: "all", label: "All", icon: null },
              { id: "movie", label: "Movies", icon: Film },
              { id: "tv", label: "Series", icon: Tv },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTypeFilter(t.id as "all" | "movie" | "tv")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-medium transition",
                    typeFilter === t.id
                      ? "bg-[#E5A93C] text-[#0A0A0D]"
                      : "text-[#A7A298] hover:text-[#F3F1EA]"
                  )}
                >
                  {Icon && <Icon className="h-3.5 w-3.5" />}
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {filteredFeed.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-[#111116] p-10 text-center text-sm text-[#8F8B82]">
            No logs match this filter yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filteredFeed.map((entry) => (
              <article
                key={entry.id}
                className="flex gap-4 rounded-2xl border border-white/[0.08] bg-[#131318] p-4 transition hover:border-white/15"
              >
                <Link href={mediaHref(entry.mediaId)} className="w-20 shrink-0">
                  <CinemaPoster
                    title={entry.media.title}
                    mediaType={entry.media.mediaType}
                    releaseYear={entry.media.releaseYear}
                    posterUrl={entry.media.posterUrl}
                    accentColor={entry.media.accentColor}
                    size="sm"
                    showTypeBadge
                  />
                </Link>
                <div className="min-w-0 flex-1 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={mediaHref(entry.mediaId)}
                        className="block truncate font-serif text-2xl leading-tight text-[#F3F1EA] hover:text-[#F2C263]"
                      >
                        {entry.media.title}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#8F8B82]">
                        <AvatarBadge
                          name={entry.author.name}
                          color={entry.author.avatarColor}
                          size="xs"
                        />
                        <span className="text-[#D8D4C9]">{entry.author.name}</span>
                        <span>·</span>
                        <span>{formatDateShort(entry.watchedAt)}</span>
                      </div>
                    </div>
                    <RatingPill rating={entry.rating} size="xs" />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={entry.status} />
                    {entry.media.mediaType === "tv" && entry.episodeCount > 0 && (
                      <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-[#CFCAC0]">
                        {entry.episodeCount}
                        {entry.media.totalEpisodes ? `/${entry.media.totalEpisodes}` : ""} eps
                      </span>
                    )}
                  </div>

                  {entry.review && (
                    <div className="text-sm">
                      <SpoilerText text={entry.review} isSpoiler={entry.isSpoiler} />
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-4 py-3">
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8F8B82]">
        {label}
      </p>
      <p className="mt-1 font-serif text-3xl text-[#F3F1EA]">{value}</p>
    </div>
  );
}
