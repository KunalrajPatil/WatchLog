import { and, eq, inArray } from "drizzle-orm";
import { db, ensureDatabaseReady } from "@/db";
import {
  aiWrappedSnapshots,
  episodeLogs,
  groupMembers,
  groups,
  mediaItems,
  users,
  watchLogs,
} from "@/db/schema";
import { parseGenres } from "@/lib/utils";
import { randomUUID } from "crypto";

export interface WrappedTopTitle {
  mediaId: string;
  title: string;
  mediaType: "movie" | "tv";
  releaseYear: number | null;
  rating: number | null;
  posterUrl: string | null;
  accentColor: string;
  directorOrCreator: string;
  reviewerName?: string;
}

export interface WrappedGenreStat {
  genre: string;
  count: number;
  percentage: number;
}

export interface WrappedMonthStat {
  month: string;
  movies: number;
  episodes: number;
  total: number;
}

export interface WrappedReviewQuote {
  title: string;
  rating: number | null;
  excerpt: string;
  authorName: string;
}

export interface WrappedStats {
  year: number;
  scope: "personal" | "group";
  subjectId: string;
  subjectName: string;
  totalMovies: number;
  totalSeries: number;
  totalEpisodes: number;
  totalRewatches: number;
  totalMinutes: number;
  totalHours: number;
  averageRating: number | null;
  highestRated: WrappedTopTitle[];
  topGenres: WrappedGenreStat[];
  topDirectors: { name: string; count: number }[];
  monthlyActivity: WrappedMonthStat[];
  peakMonth: string;
  cinemaPersona: string;
  reviewQuotes: WrappedReviewQuote[];
  memberCount: number;
  mostActiveMember?: { name: string; username: string; count: number } | null;
}

export interface WrappedNarrative {
  headline: string;
  personaTitle: string;
  personaSummary: string;
  highlights: string[];
  closingToast: string;
  nextWatchPrompt: string;
}

export interface WrappedSnapshotResult {
  id: string;
  year: number;
  scope: "personal" | "group";
  provider: string;
  isAiEnhanced: boolean;
  generatedAt: string;
  stats: WrappedStats;
  narrative: WrappedNarrative;
  llmPromptPayload: {
    systemInstruction: string;
    modelHint: string;
    context: {
      year: number;
      scope: "personal" | "group";
      totals: {
        movies: number;
        series: number;
        episodes: number;
        hours: number;
        averageRating: number | null;
      };
      topGenres: WrappedGenreStat[];
      topDirectors: { name: string; count: number }[];
      highestRated: { title: string; rating: number | null; type: string }[];
      reviewExcerpts: WrappedReviewQuote[];
    };
    expectedOutputSchema: Record<string, string>;
  };
}

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function derivePersona(stats: {
  totalMovies: number;
  totalEpisodes: number;
  topGenres: WrappedGenreStat[];
  averageRating: number | null;
  totalRewatches: number;
}): string {
  const leadGenre = stats.topGenres[0]?.genre ?? "";
  if (stats.totalEpisodes >= 20 && stats.totalEpisodes > stats.totalMovies * 3) {
    return "The Prestige Binge Architect";
  }
  if (leadGenre === "Sci-Fi") return "The Midnight Sci-Fi Voyager";
  if (leadGenre === "Drama") return "The Velvet Curtain Auteur";
  if (leadGenre === "Animation") return "The Frame-by-Frame Dreamer";
  if (leadGenre === "Romance") return "The Neon Nostalgia Romantic";
  if (leadGenre === "Thriller" || leadGenre === "Mystery") return "The After-Hours Detective";
  if (stats.totalRewatches >= 3) return "The Comfort-Reel Archivist";
  if (stats.averageRating !== null && stats.averageRating >= 9) return "The Enthusiastic Cinephile";
  return "The Private Projectionist";
}

export async function computeWrappedStats(params: {
  year: number;
  scope: "personal" | "group";
  userId: string;
  groupId?: string;
}): Promise<WrappedStats> {
  await ensureDatabaseReady();

  let targetUserIds: string[] = [params.userId];
  let subjectId = params.userId;
  let subjectName = "Your Year";

  if (params.scope === "group" && params.groupId) {
    const [group] = await db
      .select()
      .from(groups)
      .where(eq(groups.id, params.groupId))
      .limit(1);
    if (!group) {
      throw new Error("Group not found");
    }
    const members = await db
      .select({ userId: groupMembers.userId })
      .from(groupMembers)
      .where(eq(groupMembers.groupId, params.groupId));
    targetUserIds = members.map((m) => m.userId);
    subjectId = group.id;
    subjectName = group.name;
  } else {
    const [u] = await db
      .select({ name: users.name })
      .from(users)
      .where(eq(users.id, params.userId))
      .limit(1);
    if (u) subjectName = u.name;
  }

  if (targetUserIds.length === 0) {
    targetUserIds = [params.userId];
  }

  const yearPrefix = `${params.year}-`;

  const memberUsers = await db
    .select({ id: users.id, name: users.name, username: users.username })
    .from(users)
    .where(inArray(users.id, targetUserIds));
  const userMap = new Map(memberUsers.map((u) => [u.id, u]));

  const logs = await db
    .select({
      log: watchLogs,
      media: mediaItems,
    })
    .from(watchLogs)
    .innerJoin(mediaItems, eq(watchLogs.mediaId, mediaItems.id))
    .where(inArray(watchLogs.userId, targetUserIds));

  const yearLogs = logs.filter(
    ({ log }) =>
      log.watchedAt.startsWith(yearPrefix) &&
      (log.status === "watched" || log.status === "watching")
  );

  const epRows = await db
    .select({
      ep: episodeLogs,
      media: mediaItems,
    })
    .from(episodeLogs)
    .innerJoin(mediaItems, eq(episodeLogs.mediaId, mediaItems.id))
    .where(inArray(episodeLogs.userId, targetUserIds));

  const yearEpisodes = epRows.filter(({ ep }) => ep.watchedAt.startsWith(yearPrefix));

  let totalMovies = 0;
  const seriesSeen = new Set<string>();
  let totalRewatches = 0;
  let totalMinutes = 0;
  const ratings: number[] = [];
  const genreCounts = new Map<string, number>();
  const directorCounts = new Map<string, number>();
  const memberActivity = new Map<string, number>();

  const monthly: WrappedMonthStat[] = MONTH_LABELS.map((month) => ({
    month,
    movies: 0,
    episodes: 0,
    total: 0,
  }));

  const bumpGenre = (genres: string[]) => {
    for (const g of genres) {
      genreCounts.set(g, (genreCounts.get(g) ?? 0) + 1);
    }
  };

  for (const { log, media } of yearLogs) {
    memberActivity.set(log.userId, (memberActivity.get(log.userId) ?? 0) + 1);
    totalRewatches += log.rewatchCount ?? 0;

    if (log.rating !== null && log.rating !== undefined) {
      ratings.push(log.rating);
    }

    if (media.mediaType === "movie" && log.status === "watched") {
      totalMovies += 1;
      const runtime = media.runtimeMinutes ?? 110;
      totalMinutes += runtime * (1 + (log.rewatchCount ?? 0));
      bumpGenre(parseGenres(media.genres));

      if (media.directorOrCreator) {
        directorCounts.set(
          media.directorOrCreator,
          (directorCounts.get(media.directorOrCreator) ?? 0) + 1
        );
      }

      const monthIdx = Number.parseInt(log.watchedAt.slice(5, 7), 10) - 1;
      if (monthIdx >= 0 && monthIdx < 12) {
        monthly[monthIdx].movies += 1;
        monthly[monthIdx].total += 1;
      }
    } else if (media.mediaType === "tv") {
      seriesSeen.add(`${log.userId}:${media.id}`);
      bumpGenre(parseGenres(media.genres));
      if (media.directorOrCreator) {
        directorCounts.set(
          media.directorOrCreator,
          (directorCounts.get(media.directorOrCreator) ?? 0) + 1
        );
      }
    }
  }

  for (const { ep, media } of yearEpisodes) {
    seriesSeen.add(`${ep.userId}:${media.id}`);
    memberActivity.set(ep.userId, (memberActivity.get(ep.userId) ?? 0) + 1);
    totalMinutes += ep.runtimeMinutes ?? media.runtimeMinutes ?? 45;
    const monthIdx = Number.parseInt(ep.watchedAt.slice(5, 7), 10) - 1;
    if (monthIdx >= 0 && monthIdx < 12) {
      monthly[monthIdx].episodes += 1;
      monthly[monthIdx].total += 1;
    }
  }

  const totalGenreHits = Array.from(genreCounts.values()).reduce((a, b) => a + b, 0) || 1;
  const topGenres: WrappedGenreStat[] = Array.from(genreCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([genre, count]) => ({
      genre,
      count,
      percentage: Math.round((count / totalGenreHits) * 100),
    }));

  const topDirectors = Array.from(directorCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({ name, count }));

  const highestRated: WrappedTopTitle[] = yearLogs
    .filter(({ log }) => log.rating !== null)
    .sort((a, b) => (b.log.rating ?? 0) - (a.log.rating ?? 0))
    .slice(0, 5)
    .map(({ log, media }) => ({
      mediaId: media.id,
      title: media.title,
      mediaType: media.mediaType,
      releaseYear: media.releaseYear,
      rating: log.rating,
      posterUrl: media.posterUrl,
      accentColor: media.accentColor,
      directorOrCreator: media.directorOrCreator,
      reviewerName: userMap.get(log.userId)?.name,
    }));

  const reviewQuotes: WrappedReviewQuote[] = yearLogs
    .filter(({ log }) => Boolean(log.review && log.review.trim().length > 10))
    .slice(0, 5)
    .map(({ log, media }) => ({
      title: media.title,
      rating: log.rating,
      excerpt: (log.review ?? "").slice(0, 180),
      authorName: userMap.get(log.userId)?.name ?? "Member",
    }));

  const peakBucket = monthly.reduce(
    (best, current) => (current.total > best.total ? current : best),
    monthly[0]
  );

  const avgRating =
    ratings.length > 0
      ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10
      : null;

  let mostActiveMember: WrappedStats["mostActiveMember"] = null;
  if (params.scope === "group" && memberActivity.size > 0) {
    const [topUserId, topCount] = Array.from(memberActivity.entries()).sort((a, b) => b[1] - a[1])[0];
    const u = userMap.get(topUserId);
    if (u) {
      mostActiveMember = { name: u.name, username: u.username, count: topCount };
    }
  }

  const totalEpisodes = yearEpisodes.length;
  const totalSeries = seriesSeen.size;
  const totalHours = Math.round((totalMinutes / 60) * 10) / 10;

  return {
    year: params.year,
    scope: params.scope,
    subjectId,
    subjectName,
    totalMovies,
    totalSeries,
    totalEpisodes,
    totalRewatches,
    totalMinutes,
    totalHours,
    averageRating: avgRating,
    highestRated,
    topGenres,
    topDirectors,
    monthlyActivity: monthly,
    peakMonth: peakBucket.total > 0 ? peakBucket.month : "—",
    cinemaPersona: derivePersona({
      totalMovies,
      totalEpisodes,
      topGenres,
      averageRating: avgRating,
      totalRewatches,
    }),
    reviewQuotes,
    memberCount: targetUserIds.length,
    mostActiveMember,
  };
}

/**
 * Builds the exact structured JSON payload intended for a future LLM call
 * (Gemini / OpenAI / Anthropic) to transform raw watch telemetry + reviews
 * into a Spotify Wrapped-style narrative card deck.
 */
export function buildWrappedPromptPayload(stats: WrappedStats): WrappedSnapshotResult["llmPromptPayload"] {
  return {
    systemInstruction:
      "You are WatchLog's cinema narrator. Turn the user's or friend group's annual movie and TV log telemetry and review excerpts into a witty, warm, film-magazine-style 'Year in Cinema' Wrapped story deck.",
    modelHint: "gemini-2.5-pro / gpt-4.1 / claude-sonnet",
    context: {
      year: stats.year,
      scope: stats.scope,
      totals: {
        movies: stats.totalMovies,
        series: stats.totalSeries,
        episodes: stats.totalEpisodes,
        hours: stats.totalHours,
        averageRating: stats.averageRating,
      },
      topGenres: stats.topGenres,
      topDirectors: stats.topDirectors,
      highestRated: stats.highestRated.map((item) => ({
        title: item.title,
        rating: item.rating,
        type: item.mediaType,
      })),
      reviewExcerpts: stats.reviewQuotes,
    },
    expectedOutputSchema: {
      headline: "Short marquee poster headline (max 8 words)",
      personaTitle: "Creative cinema archetype title",
      personaSummary: "2-sentence editorial summary referencing actual titles and genres",
      highlights: "Array of 3 memorable insights based on runtime, cadence, and ratings",
      closingToast: "One-line toast for the end card",
      nextWatchPrompt: "Recommended double-feature direction for next year",
    },
  };
}

function buildRulesNarrative(stats: WrappedStats): WrappedNarrative {
  const lead = stats.highestRated[0];
  const topGenre = stats.topGenres[0]?.genre ?? "Cinema";
  const secondGenre = stats.topGenres[1]?.genre;

  const headline =
    stats.scope === "group"
      ? `${stats.subjectName}'s ${stats.year} Reel`
      : `${stats.year}, Frame by Frame`;

  const hasActivity = stats.totalMovies > 0 || stats.totalEpisodes > 0;

  const personaSummary = hasActivity
    ? `Across ${stats.totalHours} hours in the dark, ${
        stats.scope === "group" ? "your crew" : "you"
      } leaned hardest into ${topGenre}${secondGenre ? ` and ${secondGenre}` : ""}${
        lead ? `, crowning ${lead.title} (${lead.rating}/10) as the year's marquee triumph.` : "."
      }`
    : `No screenings logged for ${stats.year} yet. Log a few movies or episodes to unlock your personalized annual reel.`;

  const highlights: string[] = [];
  if (stats.peakMonth !== "—") {
    highlights.push(`${stats.peakMonth} was your busiest screening month.`);
  }
  if (stats.averageRating !== null) {
    highlights.push(
      `Average score landed at ${stats.averageRating}/10 across all rated entries.`
    );
  }
  if (stats.totalEpisodes > 0) {
    highlights.push(
      `Tracked ${stats.totalEpisodes} episode${stats.totalEpisodes === 1 ? "" : "s"} across ${stats.totalSeries} series.`
    );
  }
  if (stats.totalRewatches > 0) {
    highlights.push(
      `Revisited favorites ${stats.totalRewatches} time${stats.totalRewatches === 1 ? "" : "s"} — comfort cinema stays undefeated.`
    );
  }
  if (highlights.length === 0) {
    highlights.push("Connect an LLM key later to turn reviews and mood shifts into custom commentary.");
  }

  return {
    headline,
    personaTitle: stats.cinemaPersona,
    personaSummary,
    highlights: highlights.slice(0, 3),
    closingToast:
      stats.scope === "group"
        ? "Roll credits on another unforgettable screening year together."
        : "Save your seat — next year's double feature is already loading.",
    nextWatchPrompt: secondGenre
      ? `Pair a hidden-gem ${secondGenre} classic with a director outside your usual rotation.`
      : `Explore a new decade or international thriller for your next screening night.`,
  };
}

/**
 * Future LLM Integration Hook:
 * When AI_PROVIDER is set to "gemini" | "openai" | "anthropic" with its matching API key,
 * replace/implement the provider switch below to return structured JSON matching WrappedNarrative.
 */
async function generateNarrative(
  stats: WrappedStats
): Promise<{ narrative: WrappedNarrative; provider: string; isAiEnhanced: boolean }> {
  const configuredProvider = (process.env.AI_PROVIDER ?? "rules-preview").toLowerCase();

  // Example future extension point:
  // if (configuredProvider === "gemini" && process.env.GEMINI_API_KEY) { ... }
  // if (configuredProvider === "openai" && process.env.OPENAI_API_KEY) { ... }
  // if (configuredProvider === "anthropic" && process.env.ANTHROPIC_API_KEY) { ... }
  void configuredProvider;

  return {
    narrative: buildRulesNarrative(stats),
    provider: "rules-preview",
    isAiEnhanced: false,
  };
}

export async function generateAndPersistWrapped(params: {
  year: number;
  scope: "personal" | "group";
  userId: string;
  groupId?: string;
}): Promise<WrappedSnapshotResult> {
  const stats = await computeWrappedStats(params);
  const { narrative, provider, isAiEnhanced } = await generateNarrative(stats);
  const llmPromptPayload = buildWrappedPromptPayload(stats);

  const id = `wrap_${randomUUID()}`;
  const generatedAt = new Date().toISOString();

  await db.insert(aiWrappedSnapshots).values({
    id,
    userId: params.scope === "personal" ? params.userId : null,
    groupId: params.scope === "group" ? params.groupId ?? null : null,
    year: params.year,
    statsJson: JSON.stringify(stats),
    aiNarrativeJson: JSON.stringify(narrative),
    provider,
    generatedAt,
  });

  return {
    id,
    year: params.year,
    scope: params.scope,
    provider,
    isAiEnhanced,
    generatedAt,
    stats,
    narrative,
    llmPromptPayload,
  };
}
