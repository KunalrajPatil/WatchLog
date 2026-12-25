"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Film,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Star,
  Tv,
  X,
} from "lucide-react";
import { CinemaPoster } from "./CinemaPoster";
import { cn, mediaHref } from "@/lib/utils";
import type { NormalizedMediaSummary } from "@/lib/tmdb";

export function SearchClient({ isSignedIn }: { isSignedIn: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [type, setType] = useState<"all" | "movie" | "tv">("all");
  const [results, setResults] = useState<NormalizedMediaSummary[]>([]);
  const [source, setSource] = useState<string>("cinemeta");
  const [liveApi, setLiveApi] = useState<boolean>(true);
  const [loading, setLoading] = useState(true);
  const [showCustomModal, setShowCustomModal] = useState(false);

  // Custom entry state
  const [customTitle, setCustomTitle] = useState("");
  const [customType, setCustomType] = useState<"movie" | "tv">("movie");
  const [customYear, setCustomYear] = useState("2026");
  const [customDirector, setCustomDirector] = useState("");
  const [customRuntime, setCustomRuntime] = useState("110");
  const [customSeasons, setCustomSeasons] = useState("1");
  const [customEpisodes, setCustomEpisodes] = useState("10");
  const [customGenres, setCustomGenres] = useState("Drama");
  const [customError, setCustomError] = useState<string | null>(null);
  const [savingCustom, setSavingCustom] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("q", query.trim());
        params.set("type", type);
        const res = await fetch(`/api/media/search?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = await res.json();
        setResults(data.results ?? []);
        setSource(data.source ?? "cinemeta");
        setLiveApi(Boolean(data.liveApi));
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          console.error(err);
        }
      } finally {
        setLoading(false);
      }
    }, 280);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, type]);

  async function handleCustomSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isSignedIn) {
      router.push("/login");
      return;
    }
    setCustomError(null);
    setSavingCustom(true);
    try {
      const res = await fetch("/api/media/custom", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaType: customType,
          title: customTitle,
          releaseYear: customYear ? Number.parseInt(customYear, 10) : null,
          directorOrCreator: customDirector,
          runtimeMinutes: customRuntime ? Number.parseInt(customRuntime, 10) : null,
          genres: customGenres
            .split(",")
            .map((g) => g.trim())
            .filter(Boolean),
          totalSeasons:
            customType === "tv" && customSeasons
              ? Number.parseInt(customSeasons, 10)
              : null,
          totalEpisodes:
            customType === "tv" && customEpisodes
              ? Number.parseInt(customEpisodes, 10)
              : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCustomError(data.error ?? "Could not add title.");
        return;
      }
      router.push(mediaHref(data.media.id));
    } catch {
      setCustomError("Network error. Please try again.");
    } finally {
      setSavingCustom(false);
    }
  }

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#E5A93C]">
            Catalog & Live API Lookup
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#F3F1EA]">
            Search & Log
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowCustomModal(true)}
          className="inline-flex items-center gap-2 self-start rounded-full border border-white/15 bg-[#17171E] px-4 py-2 text-sm font-medium text-[#F3F1EA] transition hover:border-[#E5A93C]/50 hover:text-[#F2C263]"
        >
          <Plus className="h-4 w-4 text-[#E5A93C]" />
          Add Custom Title
        </button>
      </div>

      {/* API source banner */}
      {liveApi ? (
        <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#4E8C7D]/30 bg-[#4E8C7D]/10 px-3.5 py-1.5 text-xs text-[#8AD0BE]">
          <Sparkles className="h-3.5 w-3.5" />
          {source === "tmdb"
            ? "Connected to live TMDB API — search any film or series worldwide."
            : source === "omdb"
              ? "Connected to live OMDb API (plus free episode data via Cinemeta)."
              : "Live free movie & series search active (Cinemeta — no API key required)."}
        </div>
      ) : (
        <div className="flex flex-col gap-2 rounded-2xl border border-[#E5A93C]/25 bg-[#E5A93C]/[0.07] px-4 py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-[#E8DEC3]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E5A93C]" />
            <p>
              External APIs are temporarily unreachable — showing the starter cinema catalog. You can also add a custom title or optional <code className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-xs text-[#F2C263]">OMDB_API_KEY</code> in <code className="font-mono text-xs">.env.local</code>.
            </p>
          </div>
          <span className="shrink-0 rounded-full border border-[#E5A93C]/30 bg-black/30 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#F2C263]">
            Offline Fallback
          </span>
        </div>
      )}

      {/* Search bar + type pills */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#8F8B82]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              liveApi
                ? "Search any movie or TV series (e.g. Inception, Breaking Bad, Past Lives)..."
                : "Search starter catalog or add a custom title..."
            }
            className="w-full rounded-2xl border border-white/12 bg-[#131318] py-3.5 pl-11 pr-10 text-sm text-[#F3F1EA] placeholder:text-[#6E6B64] shadow-lg focus:border-[#E5A93C]/60 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8F8B82] hover:text-[#F3F1EA]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-2xl border border-white/10 bg-[#131318] p-1 self-start">
          {[
            { id: "all", label: "All", icon: null },
            { id: "movie", label: "Movies", icon: Film },
            { id: "tv", label: "Series", icon: Tv },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = type === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setType(tab.id as "all" | "movie" | "tv")}
                className={cn(
                  "flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium transition",
                  active
                    ? "bg-[#E5A93C] text-[#0A0A0D]"
                    : "text-[#A7A298] hover:text-[#F3F1EA]"
                )}
              >
                {Icon && <Icon className="h-3.5 w-3.5" />}
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-[#8F8B82]">
          <Loader2 className="h-6 w-6 animate-spin text-[#E5A93C]" />
          <p className="mt-3 text-sm">Searching the reels...</p>
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#111116] p-12 text-center space-y-3">
          <p className="font-serif text-2xl text-[#F3F1EA]">No matching titles found</p>
          <p className="text-sm text-[#8F8B82]">
            Try another keyword, connect your TMDB API key, or add this title manually.
          </p>
          <button
            type="button"
            onClick={() => {
              setCustomTitle(query);
              setShowCustomModal(true);
            }}
            className="mt-2 inline-flex items-center gap-2 rounded-full bg-[#E5A93C] px-4 py-2 text-xs font-semibold text-[#0A0A0D] hover:bg-[#F2C263]"
          >
            <Plus className="h-3.5 w-3.5" /> Add &ldquo;{query || "Custom Title"}&rdquo;
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs font-mono uppercase tracking-wider text-[#8F8B82]">
            {query ? `Results for "${query}"` : liveApi ? "Popular & Trending Now" : "Starter Cinema Catalog"} · {results.length} titles
          </p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {results.map((item) => (
              <Link
                key={item.id}
                href={mediaHref(item.id)}
                className="group space-y-2 focus:outline-none"
              >
                <div className="relative">
                  <CinemaPoster
                    title={item.title}
                    mediaType={item.mediaType}
                    releaseYear={item.releaseYear}
                    directorOrCreator={item.directorOrCreator}
                    posterUrl={item.posterUrl}
                    accentColor={item.accentColor}
                    showTypeBadge
                  />
                  {item.externalRating !== null && (
                    <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded bg-[#0A0A0D]/85 px-1.5 py-0.5 font-mono text-[10px] text-[#F2C263] backdrop-blur-sm border border-white/10">
                      <Star className="h-2.5 w-2.5 fill-[#E5A93C] text-[#E5A93C]" />
                      {item.externalRating.toFixed(1)}
                    </span>
                  )}
                </div>
                <div className="space-y-0.5 px-0.5">
                  <p className="truncate text-sm font-medium text-[#F3F1EA] group-hover:text-[#F2C263] transition">
                    {item.title}
                  </p>
                  <p className="truncate text-xs text-[#8F8B82]">
                    {item.releaseYear ?? "—"}
                    {item.genres[0] ? ` · ${item.genres[0]}` : ""}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Custom Title Modal */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-white/12 bg-[#131318] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl text-[#F3F1EA]">Add a Custom Title</h2>
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="text-[#8F8B82] hover:text-[#F3F1EA]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {customError && (
              <p className="rounded-lg border border-[#C84B52]/40 bg-[#C84B52]/12 px-3 py-2 text-xs text-[#F2A0A5]">
                {customError}
              </p>
            )}
            <form onSubmit={handleCustomSubmit} className="space-y-3.5">
              <div className="flex gap-2">
                {(["movie", "tv"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setCustomType(t);
                      setCustomRuntime(t === "tv" ? "45" : "110");
                    }}
                    className={cn(
                      "flex-1 rounded-lg border py-2 text-xs font-medium transition",
                      customType === t
                        ? "border-[#E5A93C] bg-[#E5A93C]/15 text-[#F2C263]"
                        : "border-white/10 bg-[#0E0E13] text-[#9A968C]"
                    )}
                  >
                    {t === "movie" ? "Movie / Film" : "TV Series"}
                  </button>
                ))}
              </div>
              <label className="block space-y-1">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#9A968C]">Title</span>
                <input
                  required
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  className="w-full rounded-lg border border-white/12 bg-[#0E0E13] px-3 py-2 text-sm text-[#F3F1EA] focus:border-[#E5A93C]/60 focus:outline-none"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[#9A968C]">Year</span>
                  <input
                    type="number"
                    value={customYear}
                    onChange={(e) => setCustomYear(e.target.value)}
                    className="w-full rounded-lg border border-white/12 bg-[#0E0E13] px-3 py-2 text-sm text-[#F3F1EA] focus:border-[#E5A93C]/60 focus:outline-none"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[#9A968C]">
                    {customType === "tv" ? "Avg Episode (min)" : "Runtime (min)"}
                  </span>
                  <input
                    type="number"
                    value={customRuntime}
                    onChange={(e) => setCustomRuntime(e.target.value)}
                    className="w-full rounded-lg border border-white/12 bg-[#0E0E13] px-3 py-2 text-sm text-[#F3F1EA] focus:border-[#E5A93C]/60 focus:outline-none"
                  />
                </label>
              </div>
              {customType === "tv" && (
                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-[#9A968C]">Seasons</span>
                    <input
                      type="number"
                      min={1}
                      value={customSeasons}
                      onChange={(e) => setCustomSeasons(e.target.value)}
                      className="w-full rounded-lg border border-white/12 bg-[#0E0E13] px-3 py-2 text-sm text-[#F3F1EA] focus:border-[#E5A93C]/60 focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-[#9A968C]">Total Episodes</span>
                    <input
                      type="number"
                      min={1}
                      value={customEpisodes}
                      onChange={(e) => setCustomEpisodes(e.target.value)}
                      className="w-full rounded-lg border border-white/12 bg-[#0E0E13] px-3 py-2 text-sm text-[#F3F1EA] focus:border-[#E5A93C]/60 focus:outline-none"
                    />
                  </label>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[#9A968C]">
                    {customType === "tv" ? "Creator" : "Director"}
                  </span>
                  <input
                    value={customDirector}
                    onChange={(e) => setCustomDirector(e.target.value)}
                    className="w-full rounded-lg border border-white/12 bg-[#0E0E13] px-3 py-2 text-sm text-[#F3F1EA] focus:border-[#E5A93C]/60 focus:outline-none"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[#9A968C]">Genres</span>
                  <input
                    value={customGenres}
                    onChange={(e) => setCustomGenres(e.target.value)}
                    placeholder="Drama, Sci-Fi"
                    className="w-full rounded-lg border border-white/12 bg-[#0E0E13] px-3 py-2 text-sm text-[#F3F1EA] focus:border-[#E5A93C]/60 focus:outline-none"
                  />
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCustomModal(false)}
                  className="rounded-lg border border-white/12 px-4 py-2 text-xs text-[#A7A298] hover:text-[#F3F1EA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCustom}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#E5A93C] px-4 py-2 text-xs font-semibold text-[#0A0A0D] hover:bg-[#F2C263] disabled:opacity-60"
                >
                  {savingCustom && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Add & Open Page
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
