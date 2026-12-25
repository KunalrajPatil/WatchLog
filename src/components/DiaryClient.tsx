"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Clock,
  Film,
  Heart,
  LayoutGrid,
  List,
  Plus,
  Search,
  Star,
  Tv,
} from "lucide-react";
import { CinemaPoster } from "./CinemaPoster";
import { RatingPill, StatusBadge } from "./Badges";
import { SpoilerText } from "./SpoilerText";
import { cn, formatDateShort, formatHours, mediaHref } from "@/lib/utils";

export interface DiaryEntry {
  id: string;
  mediaId: string;
  status: string;
  rating: number | null;
  review: string | null;
  isSpoiler: boolean;
  isFavorite: boolean;
  rewatchCount: number;
  watchedAt: string;
  episodeCount: number;
  media: {
    id: string;
    title: string;
    mediaType: "movie" | "tv";
    releaseYear: number | null;
    runtimeMinutes: number | null;
    directorOrCreator: string;
    posterUrl: string | null;
    accentColor: string;
    totalEpisodes: number | null;
    genres: string[];
  };
}

export function DiaryClient({
  entries,
  totalEpisodes,
  totalMinutes,
}: {
  entries: DiaryEntry[];
  totalEpisodes: number;
  totalMinutes: number;
}) {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<"all" | "movie" | "tv">("all");
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");

  const filtered = useMemo(() => {
    return entries.filter((item) => {
      if (statusFilter === "favorites" && !item.isFavorite) return false;
      if (statusFilter !== "all" && statusFilter !== "favorites" && item.status !== statusFilter)
        return false;
      if (typeFilter !== "all" && item.media.mediaType !== typeFilter) return false;
      if (
        query.trim() &&
        !item.media.title.toLowerCase().includes(query.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [entries, query, statusFilter, typeFilter]);

  const moviesCount = entries.filter(
    (e) => e.media.mediaType === "movie" && e.status === "watched"
  ).length;
  const seriesCount = entries.filter(
    (e) => e.media.mediaType === "tv" && (e.status === "watched" || e.status === "watching")
  ).length;
  const rated = entries.map((e) => e.rating).filter((r): r is number => r !== null);
  const avgRating =
    rated.length > 0
      ? (rated.reduce((a, b) => a + b, 0) / rated.length).toFixed(1)
      : "—";

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#E5A93C]">
            Personal Archive
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#F3F1EA]">
            My Watch Diary
          </h1>
        </div>
        <Link
          href="/search"
          className="inline-flex items-center gap-2 self-start rounded-full bg-[#E5A93C] px-5 py-2.5 text-sm font-semibold text-[#0A0A0D] transition hover:bg-[#F2C263]"
        >
          <Plus className="h-4 w-4" /> Log Title
        </Link>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Metric icon={Film} label="Movies" value={String(moviesCount)} />
        <Metric icon={Tv} label="Series" value={String(seriesCount)} />
        <Metric icon={Tv} label="Episodes" value={String(totalEpisodes)} />
        <Metric icon={Clock} label="Screen Time" value={formatHours(totalMinutes)} />
        <Metric icon={Star} label="Avg Score" value={avgRating === "—" ? "—" : `${avgRating}/10`} />
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "all", label: "All" },
            { id: "watched", label: "Watched" },
            { id: "watching", label: "Watching" },
            { id: "watchlist", label: "Watchlist" },
            { id: "favorites", label: "Favorites" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-medium transition",
                statusFilter === tab.id
                  ? "border-[#E5A93C] bg-[#E5A93C]/15 text-[#F2C263]"
                  : "border-white/10 bg-[#131318] text-[#A7A298] hover:text-[#F3F1EA]"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8F8B82]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter diary..."
              className="w-48 rounded-full border border-white/12 bg-[#131318] py-1.5 pl-8 pr-3 text-xs text-[#F3F1EA] placeholder:text-[#6E6B64] focus:border-[#E5A93C]/60 focus:outline-none"
            />
          </div>

          <div className="flex rounded-full border border-white/10 bg-[#131318] p-0.5 text-xs">
            {(["all", "movie", "tv"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={cn(
                  "rounded-full px-3 py-1 font-medium capitalize transition",
                  typeFilter === t ? "bg-white/12 text-[#F3F1EA]" : "text-[#8F8B82]"
                )}
              >
                {t === "tv" ? "TV" : t}
              </button>
            ))}
          </div>

          <div className="flex rounded-full border border-white/10 bg-[#131318] p-0.5">
            <button
              type="button"
              onClick={() => setView("grid")}
              title="Poster grid"
              className={cn(
                "rounded-full p-1.5 transition",
                view === "grid" ? "bg-white/12 text-[#F3F1EA]" : "text-[#8F8B82]"
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              title="Timeline list"
              className={cn(
                "rounded-full p-1.5 transition",
                view === "list" ? "bg-white/12 text-[#F3F1EA]" : "text-[#8F8B82]"
              )}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Empty state */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#111116] p-12 text-center space-y-3">
          <p className="font-serif text-2xl text-[#F3F1EA]">
            {entries.length === 0 ? "Your cinema diary is empty" : "No entries match this filter"}
          </p>
          <p className="text-sm text-[#8F8B82]">
            {entries.length === 0
              ? "Search for a movie or TV series to log your first rating and review."
              : "Try switching tabs or clearing your filter."}
          </p>
          {entries.length === 0 && (
            <Link
              href="/search"
              className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#E5A93C] px-4 py-2 text-xs font-semibold text-[#0A0A0D]"
            >
              <Plus className="h-3.5 w-3.5" /> Find something to log
            </Link>
          )}
        </div>
      ) : view === "grid" ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {filtered.map((entry) => (
            <Link
              key={entry.id}
              href={mediaHref(entry.mediaId)}
              className="group space-y-2"
            >
              <div className="relative">
                <CinemaPoster
                  title={entry.media.title}
                  mediaType={entry.media.mediaType}
                  releaseYear={entry.media.releaseYear}
                  directorOrCreator={entry.media.directorOrCreator}
                  posterUrl={entry.media.posterUrl}
                  accentColor={entry.media.accentColor}
                  showTypeBadge
                />
                {entry.isFavorite && (
                  <span className="absolute right-2 top-2 rounded-full bg-[#0A0A0D]/80 p-1 backdrop-blur-sm">
                    <Heart className="h-3.5 w-3.5 fill-[#C84B52] text-[#C84B52]" />
                  </span>
                )}
                {entry.rating !== null && (
                  <div className="absolute bottom-2 right-2">
                    <RatingPill rating={entry.rating} size="xs" />
                  </div>
                )}
              </div>
              <div className="space-y-0.5 px-0.5">
                <p className="truncate text-sm font-medium text-[#F3F1EA] group-hover:text-[#F2C263]">
                  {entry.media.title}
                </p>
                <p className="truncate text-xs text-[#8F8B82]">
                  {formatDateShort(entry.watchedAt)}
                  {entry.media.mediaType === "tv" && entry.episodeCount > 0
                    ? ` · ${entry.episodeCount} eps`
                    : ""}
                </p>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((entry) => (
            <article
              key={entry.id}
              className="flex gap-4 rounded-2xl border border-white/[0.08] bg-[#131318] p-4"
            >
              <Link href={mediaHref(entry.mediaId)} className="w-16 sm:w-20 shrink-0">
                <CinemaPoster
                  title={entry.media.title}
                  mediaType={entry.media.mediaType}
                  releaseYear={entry.media.releaseYear}
                  posterUrl={entry.media.posterUrl}
                  accentColor={entry.media.accentColor}
                  size="sm"
                />
              </Link>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link
                      href={mediaHref(entry.mediaId)}
                      className="font-serif text-xl sm:text-2xl text-[#F3F1EA] hover:text-[#F2C263]"
                    >
                      {entry.media.title}
                    </Link>
                    <p className="text-xs text-[#8F8B82]">
                      {entry.media.releaseYear ?? "—"} · {formatDateShort(entry.watchedAt)}
                      {entry.media.mediaType === "tv" && entry.episodeCount > 0
                        ? ` · ${entry.episodeCount}${entry.media.totalEpisodes ? `/${entry.media.totalEpisodes}` : ""} episodes`
                        : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={entry.status} />
                    <RatingPill rating={entry.rating} size="sm" />
                  </div>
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
    </div>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#131318] px-4 py-3.5">
      <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-[#8F8B82]">
        <Icon className="h-3.5 w-3.5 text-[#E5A93C]" />
        {label}
      </div>
      <p className="mt-1 font-serif text-2xl sm:text-3xl text-[#F3F1EA]">{value}</p>
    </div>
  );
}
