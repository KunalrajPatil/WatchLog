"use client";

import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Code2,
  Film,
  Loader2,
  Sparkles,
  Ticket,
  Tv,
  Users,
} from "lucide-react";
import { CinemaPoster } from "./CinemaPoster";
import { RatingPill } from "./Badges";
import { cn } from "@/lib/utils";
import type { WrappedSnapshotResult } from "@/lib/ai/wrapped-generator";

interface SimpleGroup {
  id: string;
  name: string;
}

const SLIDE_COUNT = 6;

export function WrappedClient({
  groups,
  initialScope,
  initialGroupId,
}: {
  groups: SimpleGroup[];
  initialScope: "personal" | "group";
  initialGroupId?: string;
}) {
  const [year, setYear] = useState(2026);
  const [scope, setScope] = useState<"personal" | "group">(initialScope);
  const [groupId, setGroupId] = useState<string>(
    initialGroupId ?? groups[0]?.id ?? ""
  );
  const [snapshot, setSnapshot] = useState<WrappedSnapshotResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [slide, setSlide] = useState(0);
  const [showPayload, setShowPayload] = useState(false);

  async function generate() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/wrapped/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          year,
          scope,
          groupId: scope === "group" ? groupId : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not generate Wrapped snapshot.");
        return;
      }
      setSnapshot(data.snapshot);
      setSlide(0);
    } catch {
      setError("Network error generating Wrapped.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (scope === "group" && !groupId) return;
    generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year, scope, groupId]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!snapshot) return;
      if (e.key === "ArrowRight") setSlide((s) => Math.min(SLIDE_COUNT - 1, s + 1));
      if (e.key === "ArrowLeft") setSlide((s) => Math.max(0, s - 1));
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [snapshot]);

  const maxMonthCount = snapshot
    ? Math.max(1, ...snapshot.stats.monthlyActivity.map((m) => m.total))
    : 1;

  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* Header & Controls */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E5A93C]/35 bg-[#E5A93C]/10 px-3 py-1 text-[11px] font-mono uppercase tracking-[0.2em] text-[#F2C263]">
            <Sparkles className="h-3.5 w-3.5" />
            AI-Ready Snapshot Engine
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#F3F1EA]">
            Year in Cinema Wrapped
          </h1>
          <p className="text-sm text-[#9A968C] max-w-xl">
            Live stats compiled from your watch diary today — structured for an LLM narrative upgrade whenever you plug in Gemini, OpenAI, or Anthropic.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={year}
            onChange={(e) => setYear(Number.parseInt(e.target.value, 10))}
            className="rounded-full border border-white/15 bg-[#131318] px-4 py-2 font-mono text-xs text-[#F3F1EA] focus:border-[#E5A93C] focus:outline-none"
          >
            {[2026, 2025, 2024].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <div className="flex rounded-full border border-white/12 bg-[#131318] p-1 text-xs">
            <button
              type="button"
              onClick={() => setScope("personal")}
              className={cn(
                "rounded-full px-3.5 py-1.5 font-medium transition",
                scope === "personal"
                  ? "bg-[#E5A93C] text-[#0A0A0D]"
                  : "text-[#A7A298]"
              )}
            >
              My Year
            </button>
            <button
              type="button"
              disabled={groups.length === 0}
              onClick={() => setScope("group")}
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 font-medium transition disabled:opacity-40",
                scope === "group"
                  ? "bg-[#E5A93C] text-[#0A0A0D]"
                  : "text-[#A7A298]"
              )}
            >
              <Users className="h-3.5 w-3.5" />
              Friend Club
            </button>
          </div>

          {scope === "group" && groups.length > 0 && (
            <select
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              className="rounded-full border border-white/15 bg-[#131318] px-4 py-2 text-xs text-[#F3F1EA] focus:border-[#E5A93C] focus:outline-none"
            >
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#C84B52]/40 bg-[#C84B52]/12 px-4 py-3 text-sm text-[#F2A0A5]">
          {error}
        </div>
      )}

      {/* Interactive Story Deck */}
      {loading && !snapshot ? (
        <div className="flex h-[460px] flex-col items-center justify-center rounded-3xl border border-white/10 bg-[#111116]">
          <Loader2 className="h-7 w-7 animate-spin text-[#E5A93C]" />
          <p className="mt-3 text-sm text-[#9A968C]">Rolling your {year} cinema reel...</p>
        </div>
      ) : snapshot ? (
        <div className="mx-auto max-w-4xl space-y-4">
          {/* Progress Story Segments */}
          <div className="grid grid-cols-6 gap-1.5">
            {Array.from({ length: SLIDE_COUNT }).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setSlide(i)}
                aria-label={`Go to slide ${i + 1}`}
                className="group h-1.5 overflow-hidden rounded-full bg-white/12"
              >
                <div
                  className={cn(
                    "h-full transition-all duration-300",
                    i <= slide ? "w-full bg-[#E5A93C]" : "w-0 bg-[#E5A93C]"
                  )}
                />
              </button>
            ))}
          </div>

          {/* Slide Canvas */}
          <div className="relative flex min-h-[460px] flex-col justify-between overflow-hidden rounded-3xl border border-white/12 bg-gradient-to-br from-[#1B140E] via-[#101016] to-[#1D1116] p-8 sm:p-12 shadow-2xl">
            <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#E5A93C]/14 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-[#C84B52]/14 blur-3xl" />

            <div className="relative z-10 flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.22em] text-[#A7A298]">
              <span>
                WatchLog Wrapped · {snapshot.year}
              </span>
              <span className="rounded-full border border-[#E5A93C]/30 bg-[#E5A93C]/10 px-2.5 py-0.5 text-[#F2C263]">
                {snapshot.isAiEnhanced ? snapshot.provider : "Deterministic Preview"}
              </span>
            </div>

            <div className="relative z-10 my-auto py-8">
              {slide === 0 && (
                <div className="space-y-5 text-center">
                  <p className="font-mono text-xs uppercase tracking-[0.28em] text-[#E5A93C]">
                    {snapshot.stats.subjectName}
                  </p>
                  <h2 className="font-serif text-5xl sm:text-7xl leading-[0.98] text-[#F3F1EA]">
                    {snapshot.narrative.headline}
                  </h2>
                  <p className="mx-auto max-w-xl text-base leading-relaxed text-[#CFCAC0]">
                    {snapshot.narrative.personaSummary}
                  </p>
                </div>
              )}

              {slide === 1 && (
                <div className="space-y-8 text-center">
                  <p className="font-mono text-xs uppercase tracking-[0.24em] text-[#E5A93C]">
                    Total Time In The Dark
                  </p>
                  <div>
                    <p className="font-serif text-7xl sm:text-8xl text-[#F2C263]">
                      {snapshot.stats.totalHours}
                    </p>
                    <p className="font-mono text-sm uppercase tracking-[0.2em] text-[#9A968C]">
                      Hours Watched in {snapshot.year}
                    </p>
                  </div>
                  <div className="mx-auto grid max-w-lg grid-cols-3 gap-4">
                    <BigStat icon={Film} label="Movies" value={snapshot.stats.totalMovies} />
                    <BigStat icon={Tv} label="Episodes" value={snapshot.stats.totalEpisodes} />
                    <BigStat icon={Sparkles} label="Series" value={snapshot.stats.totalSeries} />
                  </div>
                </div>
              )}

              {slide === 2 && (
                <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:items-center">
                  <div className="space-y-4">
                    <p className="font-mono text-xs uppercase tracking-[0.24em] text-[#E5A93C]">
                      Genre DNA
                    </p>
                    <h3 className="font-serif text-4xl text-[#F3F1EA]">
                      What lit up your screen
                    </h3>
                    {snapshot.stats.topGenres.length === 0 ? (
                      <p className="text-sm text-[#8F8B82]">Log more titles to reveal genre DNA.</p>
                    ) : (
                      <div className="space-y-3">
                        {snapshot.stats.topGenres.map((g, idx) => (
                          <div key={g.genre} className="space-y-1">
                            <div className="flex justify-between text-xs font-mono">
                              <span className="text-[#F3F1EA]">{g.genre}</span>
                              <span className="text-[#F2C263]">{g.percentage}%</span>
                            </div>
                            <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
                              <div
                                className="h-full rounded-full transition-all duration-700"
                                style={{
                                  width: `${Math.max(8, g.percentage)}%`,
                                  backgroundColor:
                                    idx === 0
                                      ? "#E5A93C"
                                      : idx === 1
                                        ? "#C84B52"
                                        : "#4E8C7D",
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-4 rounded-2xl border border-white/10 bg-black/25 p-5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#A7A298]">
                      Favorite Directors & Creators
                    </p>
                    {snapshot.stats.topDirectors.length === 0 ? (
                      <p className="text-sm text-[#8F8B82]">No director credits logged yet.</p>
                    ) : (
                      <ul className="space-y-2.5">
                        {snapshot.stats.topDirectors.map((d, idx) => (
                          <li
                            key={d.name}
                            className="flex items-center justify-between border-b border-white/[0.06] pb-2 last:border-0 last:pb-0"
                          >
                            <span className="flex items-center gap-2.5 text-sm text-[#F3F1EA]">
                              <span className="font-mono text-xs text-[#E5A93C]">
                                0{idx + 1}
                              </span>
                              {d.name}
                            </span>
                            <span className="font-mono text-xs text-[#9A968C]">
                              {d.count} title{d.count === 1 ? "" : "s"}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}

              {slide === 3 && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs uppercase tracking-[0.24em] text-[#E5A93C]">
                        Screening Rhythm
                      </p>
                      <h3 className="font-serif text-4xl text-[#F3F1EA]">
                        Peak Month:{" "}
                        <span className="italic text-[#F2C263]">
                          {snapshot.stats.peakMonth}
                        </span>
                      </h3>
                    </div>
                    <p className="font-mono text-xs text-[#9A968C]">
                      Movies + TV episodes logged per month
                    </p>
                  </div>

                  <div className="grid h-48 grid-cols-12 items-end gap-2 pt-4">
                    {snapshot.stats.monthlyActivity.map((m) => {
                      const heightPct = m.total > 0 ? Math.max(12, Math.round((m.total / maxMonthCount) * 100)) : 4;
                      const isPeak = m.month === snapshot.stats.peakMonth && m.total > 0;
                      return (
                        <div key={m.month} className="flex h-full flex-col items-center justify-end gap-2">
                          <span className="font-mono text-[10px] text-[#A7A298]">
                            {m.total > 0 ? m.total : ""}
                          </span>
                          <div
                            className={cn(
                              "w-full rounded-t-md transition-all duration-500",
                              isPeak
                                ? "bg-gradient-to-t from-[#E5A93C] to-[#F2C263]"
                                : m.total > 0
                                  ? "bg-white/25"
                                  : "bg-white/[0.06]"
                            )}
                            style={{ height: `${heightPct}%` }}
                            title={`${m.month}: ${m.movies} movies, ${m.episodes} episodes`}
                          />
                          <span className="font-mono text-[10px] text-[#8F8B82]">
                            {m.month[0]}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {slide === 4 && (
                <div className="space-y-6">
                  <div className="text-center space-y-1">
                    <p className="font-mono text-xs uppercase tracking-[0.24em] text-[#E5A93C]">
                      Top Rated Marquee
                    </p>
                    <h3 className="font-serif text-4xl text-[#F3F1EA]">
                      Your Standout Screenings
                    </h3>
                  </div>

                  {snapshot.stats.highestRated.length === 0 ? (
                    <p className="text-center text-sm text-[#8F8B82]">
                      Rate your watched titles out of 10 to unlock your Top 5 marquee!
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                      {snapshot.stats.highestRated.map((item, idx) => (
                        <div key={`${item.mediaId}-${idx}`} className="space-y-1.5 text-center">
                          <CinemaPoster
                            title={item.title}
                            mediaType={item.mediaType}
                            releaseYear={item.releaseYear}
                            posterUrl={item.posterUrl}
                            accentColor={item.accentColor}
                            size="sm"
                          />
                          <p className="truncate text-xs font-medium text-[#F3F1EA]">
                            {item.title}
                          </p>
                          <div className="flex justify-center">
                            <RatingPill rating={item.rating} size="xs" />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {snapshot.stats.reviewQuotes[0] && (
                    <blockquote className="mx-auto max-w-xl rounded-xl border border-white/10 bg-black/30 px-5 py-3.5 text-center font-serif italic text-lg text-[#EAE5D8]">
                      &ldquo;{snapshot.stats.reviewQuotes[0].excerpt}&rdquo;
                      <footer className="mt-1 font-mono not-italic text-[10px] uppercase tracking-widest text-[#9A968C]">
                        — {snapshot.stats.reviewQuotes[0].authorName} on {snapshot.stats.reviewQuotes[0].title}
                      </footer>
                    </blockquote>
                  )}
                </div>
              )}

              {slide === 5 && (
                <div className="mx-auto max-w-xl space-y-5">
                  <div className="ticket-notch rounded-2xl border border-[#E5A93C]/35 bg-[#121116] p-7 text-center shadow-2xl space-y-4">
                    <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.24em] text-[#E5A93C]">
                      <Ticket className="h-3.5 w-3.5" />
                      Cinema Persona · Admit One
                    </div>
                    <h3 className="font-serif text-4xl sm:text-5xl text-[#F3F1EA]">
                      {snapshot.narrative.personaTitle}
                    </h3>
                    <div className="mx-auto h-px w-24 border-t border-dashed border-[#E5A93C]/40" />
                    <ul className="space-y-1.5 text-sm text-[#CFCAC0]">
                      {snapshot.narrative.highlights.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                    {snapshot.stats.mostActiveMember && (
                      <p className="rounded-lg bg-[#E5A93C]/10 px-3 py-2 text-xs text-[#F2C263]">
                        Most active club member: <strong>{snapshot.stats.mostActiveMember.name}</strong> ({snapshot.stats.mostActiveMember.count} logs)
                      </p>
                    )}
                    <p className="font-serif italic text-base text-[#A7A298]">
                      {snapshot.narrative.closingToast}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Slide Controls */}
            <div className="relative z-10 flex items-center justify-between pt-4 border-t border-white/[0.08]">
              <button
                type="button"
                disabled={slide === 0}
                onClick={() => setSlide((s) => Math.max(0, s - 1))}
                className="inline-flex items-center gap-1 rounded-full border border-white/12 px-4 py-2 text-xs font-medium text-[#F3F1EA] hover:border-[#E5A93C]/40 disabled:opacity-35"
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </button>

              <span className="font-mono text-xs text-[#8F8B82]">
                {String(slide + 1).padStart(2, "0")} / {String(SLIDE_COUNT).padStart(2, "0")}
              </span>

              <button
                type="button"
                disabled={slide === SLIDE_COUNT - 1}
                onClick={() => setSlide((s) => Math.min(SLIDE_COUNT - 1, s + 1))}
                className="inline-flex items-center gap-1 rounded-full bg-[#E5A93C] px-4 py-2 text-xs font-semibold text-[#0A0A0D] hover:bg-[#F2C263] disabled:opacity-35"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* LLM Enhancement Slot Inspector */}
          <div className="rounded-2xl border border-dashed border-[#E5A93C]/30 bg-[#111116] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E5A93C]/12 text-[#E5A93C]">
                  <Code2 className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-medium text-[#F3F1EA]">
                    Future AI / LLM Enhancement Slot
                  </p>
                  <p className="text-xs text-[#8F8B82]">
                    Wire <code className="font-mono text-[#F2C263]">GEMINI_API_KEY</code>,{" "}
                    <code className="font-mono text-[#F2C263]">OPENAI_API_KEY</code>, or{" "}
                    <code className="font-mono text-[#F2C263]">ANTHROPIC_API_KEY</code> into{" "}
                    <code className="font-mono text-[#CFCAC0]">src/lib/ai/wrapped-generator.ts</code>.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPayload((v) => !v)}
                className="rounded-full border border-white/12 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider text-[#F2C263] hover:border-[#E5A93C]/50"
              >
                {showPayload ? "Hide JSON Payload" : "Inspect LLM Payload"}
              </button>
            </div>

            {showPayload && (
              <pre className="max-h-72 overflow-auto rounded-xl border border-white/[0.08] bg-[#0A0A0D] p-4 font-mono text-[11px] leading-relaxed text-[#CFCAC0]">
                {JSON.stringify(snapshot.llmPromptPayload, null, 2)}
              </pre>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function BigStat({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
      <Icon className="mx-auto h-4 w-4 text-[#E5A93C]" />
      <p className="mt-1 font-serif text-3xl text-[#F3F1EA]">{value}</p>
      <p className="font-mono text-[10px] uppercase tracking-wider text-[#9A968C]">
        {label}
      </p>
    </div>
  );
}
