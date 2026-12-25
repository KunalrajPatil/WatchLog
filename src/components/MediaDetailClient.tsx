"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCheck,
  Clock,
  Eye,
  Film,
  Heart,
  Loader2,
  RotateCcw,
  Star,
  Trash2,
  Tv,
  Users,
} from "lucide-react";
import { CinemaPoster } from "./CinemaPoster";
import { AvatarBadge, RatingPill, StatusBadge } from "./Badges";
import { SpoilerText } from "./SpoilerText";
import {
  cn,
  formatDateShort,
  formatRating,
  formatRuntime,
  ratingLabel,
  todayIsoDate,
} from "@/lib/utils";
import type { NormalizedEpisode, NormalizedMediaDetail } from "@/lib/tmdb";

interface UserLogState {
  status: "watched" | "watching" | "watchlist" | "dropped";
  rating: number | null;
  review: string | null;
  isSpoiler: boolean;
  isFavorite: boolean;
  rewatchCount: number;
  watchedAt: string;
}

interface WatchedEp {
  seasonNumber: number;
  episodeNumber: number;
  episodeTitle: string | null;
  rating: number | null;
  watchedAt: string;
}

interface FriendLog {
  userId: string;
  name: string;
  username: string;
  avatarColor: string;
  status: string;
  rating: number | null;
  review: string | null;
  isSpoiler: boolean;
  watchedAt: string;
  episodeCount: number;
}

export function MediaDetailClient({
  media,
  initialLog,
  initialWatchedEpisodes,
  friendLogs,
  isSignedIn,
}: {
  media: NormalizedMediaDetail;
  initialLog: UserLogState | null;
  initialWatchedEpisodes: WatchedEp[];
  friendLogs: FriendLog[];
  isSignedIn: boolean;
}) {
  const router = useRouter();

  // Log form state
  const [hasSavedLog, setHasSavedLog] = useState(Boolean(initialLog));
  const [status, setStatus] = useState<UserLogState["status"]>(
    initialLog?.status ?? (media.mediaType === "tv" ? "watching" : "watched")
  );
  const [rating, setRating] = useState<number | null>(initialLog?.rating ?? null);
  const [review, setReview] = useState(initialLog?.review ?? "");
  const [isSpoiler, setIsSpoiler] = useState(initialLog?.isSpoiler ?? false);
  const [isFavorite, setIsFavorite] = useState(initialLog?.isFavorite ?? false);
  const [rewatchCount, setRewatchCount] = useState(initialLog?.rewatchCount ?? 0);
  const [watchedAt, setWatchedAt] = useState(initialLog?.watchedAt ?? todayIsoDate());

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Episode tracking state (for TV)
  const [watchedEpisodes, setWatchedEpisodes] = useState<WatchedEp[]>(
    initialWatchedEpisodes
  );
  const [activeSeason, setActiveSeason] = useState<number>(
    media.seasons[0]?.seasonNumber ?? 1
  );
  const [seasonEpisodes, setSeasonEpisodes] = useState<NormalizedEpisode[]>(
    (media.seasons[0]?.episodes as NormalizedEpisode[] | undefined) ?? []
  );
  const [loadingSeason, setLoadingSeason] = useState(false);
  const [busyEpisodeKey, setBusyEpisodeKey] = useState<string | null>(null);
  const [busyBulkSeason, setBusyBulkSeason] = useState(false);

  const watchedKeySet = new Set(
    watchedEpisodes.map((ep) => `${ep.seasonNumber}:${ep.episodeNumber}`)
  );

  useEffect(() => {
    if (media.mediaType !== "tv" || media.seasons.length === 0) return;

    const cached = media.seasons.find((s) => s.seasonNumber === activeSeason);
    if (cached?.episodes && cached.episodes.length > 0) {
      setSeasonEpisodes(cached.episodes as NormalizedEpisode[]);
      return;
    }

    let cancelled = false;
    setLoadingSeason(true);
    fetch(`/api/media/${encodeURIComponent(media.id)}/seasons/${activeSeason}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) {
          setSeasonEpisodes(data.episodes ?? []);
        }
      })
      .catch(() => {
        if (!cancelled) setSeasonEpisodes([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingSeason(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeSeason, media.id, media.mediaType, media.seasons]);

  function flash(type: "ok" | "err", text: string) {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3200);
  }

  function mediaSnapshot() {
    return {
      id: media.id,
      tmdbId: media.tmdbId,
      mediaType: media.mediaType,
      title: media.title,
      originalTitle: media.originalTitle,
      tagline: media.tagline,
      overview: media.overview,
      releaseYear: media.releaseYear,
      runtimeMinutes: media.runtimeMinutes,
      genres: media.genres,
      directorOrCreator: media.directorOrCreator,
      posterUrl: media.posterUrl,
      backdropUrl: media.backdropUrl,
      accentColor: media.accentColor,
      totalSeasons: media.totalSeasons,
      totalEpisodes: media.totalEpisodes,
      externalRating: media.externalRating,
      source: media.source,
    };
  }

  async function saveLog(e: React.FormEvent) {
    e.preventDefault();
    if (!isSignedIn) {
      router.push("/login");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaId: media.id,
          media: mediaSnapshot(),
          status,
          rating,
          review: review.trim() || null,
          isSpoiler,
          isFavorite,
          rewatchCount,
          watchedAt,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        flash("err", data.error ?? "Could not save log.");
        return;
      }
      setHasSavedLog(true);
      flash("ok", "Saved to your cinema diary.");
      router.refresh();
    } catch {
      flash("err", "Network error while saving.");
    } finally {
      setSaving(false);
    }
  }

  async function removeLog() {
    if (!isSignedIn) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/logs/${encodeURIComponent(media.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        flash("err", "Could not remove log.");
        return;
      }
      setHasSavedLog(false);
      setRating(null);
      setReview("");
      setIsFavorite(false);
      setIsSpoiler(false);
      flash("ok", "Removed from diary.");
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  async function toggleEpisode(ep: NormalizedEpisode) {
    if (!isSignedIn) {
      router.push("/login");
      return;
    }
    const key = `${ep.seasonNumber}:${ep.episodeNumber}`;
    const nextWatched = !watchedKeySet.has(key);
    setBusyEpisodeKey(key);
    try {
      const res = await fetch("/api/episodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaId: media.id,
          media: mediaSnapshot(),
          seasonNumber: ep.seasonNumber,
          episodeNumber: ep.episodeNumber,
          episodeTitle: ep.title,
          runtimeMinutes: ep.runtimeMinutes ?? media.runtimeMinutes ?? 45,
          watched: nextWatched,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        flash("err", data.error ?? "Could not update episode.");
        return;
      }
      setWatchedEpisodes(data.watchedEpisodes ?? []);
      if (data.userLog) {
        setHasSavedLog(true);
        setStatus(data.userLog.status);
      }
      router.refresh();
    } catch {
      flash("err", "Network error updating episode.");
    } finally {
      setBusyEpisodeKey(null);
    }
  }

  async function toggleWholeSeason(markWatched: boolean) {
    if (!isSignedIn) {
      router.push("/login");
      return;
    }
    if (seasonEpisodes.length === 0) return;
    setBusyBulkSeason(true);
    try {
      const res = await fetch("/api/episodes/season", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaId: media.id,
          media: mediaSnapshot(),
          seasonNumber: activeSeason,
          watched: markWatched,
          episodes: seasonEpisodes.map((ep) => ({
            episodeNumber: ep.episodeNumber,
            episodeTitle: ep.title,
            runtimeMinutes: ep.runtimeMinutes ?? media.runtimeMinutes ?? 45,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        flash("err", data.error ?? "Could not update season.");
        return;
      }
      setWatchedEpisodes(data.watchedEpisodes ?? []);
      if (data.userLog) {
        setHasSavedLog(true);
        setStatus(data.userLog.status);
      }
      flash(
        "ok",
        markWatched
          ? `Marked all of Season ${activeSeason} watched.`
          : `Cleared Season ${activeSeason}.`
      );
      router.refresh();
    } finally {
      setBusyBulkSeason(false);
    }
  }

  const totalShowEpisodes =
    media.totalEpisodes ??
    media.seasons.reduce((acc, s) => acc + s.episodeCount, 0);
  const progressPct =
    totalShowEpisodes > 0
      ? Math.min(100, Math.round((watchedEpisodes.length / totalShowEpisodes) * 100))
      : 0;
  const seasonWatchedCount = seasonEpisodes.filter((ep) =>
    watchedKeySet.has(`${ep.seasonNumber}:${ep.episodeNumber}`)
  ).length;
  const allSeasonWatched =
    seasonEpisodes.length > 0 && seasonWatchedCount === seasonEpisodes.length;

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 text-sm text-[#A7A298] hover:text-[#F3F1EA] transition"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        {toast && (
          <div
            className={cn(
              "rounded-full border px-4 py-1.5 text-xs font-medium",
              toast.type === "ok"
                ? "border-[#4E8C7D]/40 bg-[#4E8C7D]/15 text-[#8AD0BE]"
                : "border-[#C84B52]/40 bg-[#C84B52]/15 text-[#F2A0A5]"
            )}
          >
            {toast.text}
          </div>
        )}
      </div>

      {/* Cinema Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#111116] p-6 sm:p-8 lg:p-10 shadow-2xl">
        {media.backdropUrl ? (
          <div
            className="pointer-events-none absolute inset-0 opacity-25 bg-cover bg-center"
            style={{ backgroundImage: `url(${media.backdropUrl})` }}
          />
        ) : (
          <div
            className="pointer-events-none absolute inset-0 opacity-35"
            style={{
              background: `radial-gradient(ellipse 80% 80% at 85% 20%, ${media.accentColor}, transparent 68%)`,
            }}
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111116] via-[#111116]/80 to-[#111116]/45" />

        <div className="relative z-10 grid grid-cols-1 gap-7 md:grid-cols-12 md:items-start">
          <div className="mx-auto w-48 md:mx-0 md:w-full md:col-span-3">
            <CinemaPoster
              title={media.title}
              mediaType={media.mediaType}
              releaseYear={media.releaseYear}
              directorOrCreator={media.directorOrCreator}
              posterUrl={media.posterUrl}
              accentColor={media.accentColor}
              size="lg"
              showTypeBadge
            />
          </div>

          <div className="md:col-span-9 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#A7A298]">
              <span className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.05] px-2.5 py-0.5 text-[#F3F1EA]">
                {media.mediaType === "movie" ? (
                  <Film className="h-3 w-3 text-[#E5A93C]" />
                ) : (
                  <Tv className="h-3 w-3 text-[#C84B52]" />
                )}
                {media.mediaType === "movie" ? "Feature Film" : "TV Series"}
              </span>
              {media.releaseYear && <span>{media.releaseYear}</span>}
              {media.runtimeMinutes && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {media.mediaType === "tv"
                    ? `${media.runtimeMinutes}m / ep`
                    : formatRuntime(media.runtimeMinutes)}
                </span>
              )}
              {media.mediaType === "tv" && media.totalSeasons && (
                <span>
                  {media.totalSeasons} Season{media.totalSeasons === 1 ? "" : "s"} ·{" "}
                  {totalShowEpisodes} eps
                </span>
              )}
              {media.externalRating !== null && (
                <span className="inline-flex items-center gap-1 text-[#F2C263]">
                  <Star className="h-3 w-3 fill-[#E5A93C] text-[#E5A93C]" />
                  {media.externalRating.toFixed(1)}{" "}
                  {media.source === "tmdb" ? "TMDB" : "IMDb"}
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <h1 className="font-serif text-4xl sm:text-5xl leading-[1.04] text-[#F3F1EA]">
                {media.title}
              </h1>
              {media.tagline && (
                <p className="font-serif italic text-lg text-[#F2C263]/85">
                  &ldquo;{media.tagline}&rdquo;
                </p>
              )}
              {media.directorOrCreator && (
                <p className="text-sm text-[#C8C3B8]">
                  {media.mediaType === "tv" ? "Created by " : "Directed by "}
                  <span className="font-medium text-[#F3F1EA]">
                    {media.directorOrCreator}
                  </span>
                </p>
              )}
            </div>

            {media.genres.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {media.genres.map((g) => (
                  <span
                    key={g}
                    className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-[#D8D4C9]"
                  >
                    {g}
                  </span>
                ))}
              </div>
            )}

            {media.overview && (
              <p className="max-w-3xl text-sm sm:text-base leading-relaxed text-[#CFCAC0]">
                {media.overview}
              </p>
            )}

            {media.mediaType === "tv" && totalShowEpisodes > 0 && (
              <div className="max-w-md space-y-1.5 pt-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-[#A7A298]">Episode Progress</span>
                  <span className="text-[#F2C263]">
                    {watchedEpisodes.length} / {totalShowEpisodes} ({progressPct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#E5A93C] to-[#F2C263] transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Log, Rate (out of 10), Review */}
        <section className="lg:col-span-5 space-y-6">
          <form
            onSubmit={saveLog}
            className="rounded-2xl border border-white/10 bg-[#131318] p-6 space-y-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#E5A93C]">
                  Your Screening Log
                </p>
                <h2 className="font-serif text-2xl text-[#F3F1EA]">
                  Rate & Review
                </h2>
              </div>
              {hasSavedLog && <StatusBadge status={status} />}
            </div>

            {!isSignedIn && (
              <div className="rounded-xl border border-[#E5A93C]/25 bg-[#E5A93C]/[0.08] p-3 text-xs text-[#E8DEC3]">
                <Link href="/login" className="font-semibold text-[#F2C263] underline">
                  Sign in
                </Link>{" "}
                to save your rating, review, and watched episodes.
              </div>
            )}

            {/* Status selector */}
            <div className="grid grid-cols-4 gap-1.5 rounded-xl border border-white/[0.08] bg-[#0D0D12] p-1">
              {(["watched", "watching", "watchlist", "dropped"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatus(s)}
                  className={cn(
                    "rounded-lg py-1.5 text-[11px] font-medium capitalize transition",
                    status === s
                      ? "bg-[#E5A93C] text-[#0A0A0D]"
                      : "text-[#9A968C] hover:text-[#F3F1EA]"
                  )}
                >
                  {s}
                </button>
              ))}
            </div>

            {/* 10-point Rating dial */}
            <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#0D0D12] p-4">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-[#9A968C]">
                  Rating (out of 10)
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="font-serif text-3xl text-[#F2C263]">
                    {rating !== null ? formatRating(rating) : "—"}
                  </span>
                  <span className="text-xs font-mono text-[#7A766E]">/ 10</span>
                  <span className="ml-1 rounded bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-mono uppercase text-[#CFCAC0]">
                    {ratingLabel(rating)}
                  </span>
                </div>
              </div>

              <input
                type="range"
                min={0.5}
                max={10}
                step={0.5}
                value={rating ?? 7.5}
                onChange={(e) => setRating(Number.parseFloat(e.target.value))}
                className="cinema-slider w-full"
              />

              <div className="flex items-center justify-between text-[10px] font-mono text-[#6E6B64]">
                <span>0.5</span>
                <span>5.0</span>
                <span>7.5</span>
                <span>10.0</span>
                {rating !== null && (
                  <button
                    type="button"
                    onClick={() => setRating(null)}
                    className="text-[#9A968C] hover:text-[#F3F1EA] underline"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Review */}
            <label className="block space-y-1.5">
              <span className="text-xs font-mono uppercase tracking-wider text-[#9A968C]">
                Written Review
              </span>
              <textarea
                rows={4}
                value={review}
                onChange={(e) => setReview(e.target.value)}
                placeholder="What stayed with you after the credits rolled?"
                className="w-full resize-y rounded-xl border border-white/12 bg-[#0D0D12] px-3.5 py-2.5 text-sm leading-relaxed text-[#F3F1EA] placeholder:text-[#66635B] focus:border-[#E5A93C]/60 focus:outline-none"
              />
            </label>

            {/* Date & toggles */}
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-wider text-[#9A968C]">
                  <Calendar className="h-3 w-3" /> Watched Date
                </span>
                <input
                  type="date"
                  value={watchedAt}
                  onChange={(e) => setWatchedAt(e.target.value)}
                  className="w-full rounded-lg border border-white/12 bg-[#0D0D12] px-3 py-2 text-xs text-[#F3F1EA] focus:border-[#E5A93C]/60 focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-wider text-[#9A968C]">
                  <RotateCcw className="h-3 w-3" /> Rewatches
                </span>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={rewatchCount}
                  onChange={(e) =>
                    setRewatchCount(Math.max(0, Number.parseInt(e.target.value || "0", 10)))
                  }
                  className="w-full rounded-lg border border-white/12 bg-[#0D0D12] px-3 py-2 text-xs text-[#F3F1EA] focus:border-[#E5A93C]/60 focus:outline-none"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setIsFavorite((v) => !v)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition",
                  isFavorite
                    ? "border-[#C84B52]/50 bg-[#C84B52]/18 text-[#F29CA1]"
                    : "border-white/12 bg-white/[0.03] text-[#9A968C] hover:text-[#F3F1EA]"
                )}
              >
                <Heart className={cn("h-3.5 w-3.5", isFavorite && "fill-[#C84B52] text-[#C84B52]")} />
                Favorite
              </button>

              <button
                type="button"
                onClick={() => setIsSpoiler((v) => !v)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition",
                  isSpoiler
                    ? "border-[#E5A93C]/50 bg-[#E5A93C]/15 text-[#F2C263]"
                    : "border-white/12 bg-white/[0.03] text-[#9A968C] hover:text-[#F3F1EA]"
                )}
              >
                <Eye className="h-3.5 w-3.5" />
                Contains Spoilers
              </button>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#E5A93C] px-4 py-2.5 text-sm font-semibold text-[#0A0A0D] transition hover:bg-[#F2C263] disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                {hasSavedLog ? "Update Log" : "Save to WatchLog"}
              </button>

              {hasSavedLog && (
                <button
                  type="button"
                  disabled={deleting}
                  onClick={removeLog}
                  title="Remove from diary"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/12 bg-[#0D0D12] text-[#9A968C] transition hover:border-[#C84B52]/50 hover:text-[#E8858A]"
                >
                  {deleting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Right: Episodes (TV) + Friend Club Takes */}
        <section className="lg:col-span-7 space-y-6">
          {media.mediaType === "tv" && (
            <div className="rounded-2xl border border-white/10 bg-[#131318] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#C84B52]">
                    Episode Checklist
                  </p>
                  <h2 className="font-serif text-2xl text-[#F3F1EA]">
                    Seasons & Episodes
                  </h2>
                </div>
                {seasonEpisodes.length > 0 && (
                  <button
                    type="button"
                    disabled={busyBulkSeason}
                    onClick={() => toggleWholeSeason(!allSeasonWatched)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-[#F3F1EA] transition hover:border-[#E5A93C]/50 hover:text-[#F2C263] disabled:opacity-60"
                  >
                    {busyBulkSeason ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCheck className="h-3.5 w-3.5 text-[#E5A93C]" />
                    )}
                    {allSeasonWatched
                      ? `Unmark Season ${activeSeason}`
                      : `Mark Season ${activeSeason} Watched`}
                  </button>
                )}
              </div>

              {media.seasons.length === 0 ? (
                <p className="text-sm text-[#8F8B82]">
                  Season episode metadata is unavailable for this custom entry yet. Search for the show directly in Search &amp; Log to load live episodes automatically.
                </p>
              ) : (
                <>
                  {/* Season tabs */}
                  <div className="flex flex-wrap gap-1.5 border-b border-white/[0.08] pb-3">
                    {media.seasons.map((s) => {
                      const countInSeason = watchedEpisodes.filter(
                        (ep) => ep.seasonNumber === s.seasonNumber
                      ).length;
                      const active = activeSeason === s.seasonNumber;
                      return (
                        <button
                          key={s.seasonNumber}
                          type="button"
                          onClick={() => setActiveSeason(s.seasonNumber)}
                          className={cn(
                            "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition",
                            active
                              ? "border-[#E5A93C]/60 bg-[#E5A93C]/15 text-[#F2C263]"
                              : "border-white/10 bg-[#0D0D12] text-[#A7A298] hover:text-[#F3F1EA]"
                          )}
                        >
                          <span>{s.name}</span>
                          <span className="font-mono text-[10px] opacity-75">
                            {countInSeason}/{s.episodeCount}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {loadingSeason ? (
                    <div className="flex items-center justify-center py-10 text-sm text-[#8F8B82]">
                      <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#E5A93C]" />
                      Loading episodes...
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
                      {seasonEpisodes.map((ep) => {
                        const key = `${ep.seasonNumber}:${ep.episodeNumber}`;
                        const checked = watchedKeySet.has(key);
                        const busy = busyEpisodeKey === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            disabled={busy}
                            onClick={() => toggleEpisode(ep)}
                            className={cn(
                              "flex w-full items-center gap-3.5 rounded-xl border px-3.5 py-3 text-left transition",
                              checked
                                ? "border-[#4E8C7D]/35 bg-[#4E8C7D]/10"
                                : "border-white/[0.07] bg-[#0D0D12] hover:border-white/20"
                            )}
                          >
                            <span
                              className={cn(
                                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition",
                                checked
                                  ? "border-[#4E8C7D] bg-[#4E8C7D] text-[#0A0A0D]"
                                  : "border-white/25 bg-transparent text-transparent"
                              )}
                            >
                              {busy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E5A93C]" />
                              ) : (
                                <Check className="h-3.5 w-3.5 stroke-[3]" />
                              )}
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[11px] text-[#E5A93C]">
                                  E{String(ep.episodeNumber).padStart(2, "0")}
                                </span>
                                <span
                                  className={cn(
                                    "truncate text-sm font-medium",
                                    checked ? "text-[#F3F1EA]" : "text-[#CFCAC0]"
                                  )}
                                >
                                  {ep.title}
                                </span>
                              </div>
                              {ep.overview && (
                                <p className="mt-0.5 line-clamp-1 text-xs text-[#7D7970]">
                                  {ep.overview}
                                </p>
                              )}
                            </div>

                            <span className="shrink-0 font-mono text-[11px] text-[#8F8B82]">
                              {ep.runtimeMinutes ? `${ep.runtimeMinutes}m` : ""}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Friend Club Takes */}
          <div className="rounded-2xl border border-white/10 bg-[#131318] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#E5A93C]">
                  Shared Clubs
                </p>
                <h2 className="font-serif text-2xl text-[#F3F1EA]">
                  What Your Friends Think
                </h2>
              </div>
              <Users className="h-5 w-5 text-[#8F8B82]" />
            </div>

            {friendLogs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/12 bg-[#0D0D12] p-5 text-sm text-[#8F8B82]">
                {isSignedIn
                  ? "No one in your friend groups has logged this title yet."
                  : "Sign in to compare ratings and reviews with your friend clubs."}
              </div>
            ) : (
              <div className="space-y-3">
                {friendLogs.map((fl) => (
                  <article
                    key={fl.userId}
                    className="rounded-xl border border-white/[0.08] bg-[#0D0D12] p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <AvatarBadge name={fl.name} color={fl.avatarColor} size="sm" />
                        <div>
                          <p className="text-sm font-medium text-[#F3F1EA]">{fl.name}</p>
                          <p className="text-xs text-[#8F8B82]">
                            @{fl.username} · {formatDateShort(fl.watchedAt)}
                            {fl.episodeCount > 0 ? ` · ${fl.episodeCount} eps` : ""}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={fl.status} />
                        <RatingPill rating={fl.rating} size="xs" />
                      </div>
                    </div>
                    {fl.review && (
                      <div className="text-sm">
                        <SpoilerText text={fl.review} isSpoiler={fl.isSpoiler} />
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
