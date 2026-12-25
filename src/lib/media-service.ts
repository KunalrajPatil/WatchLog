import { eq } from "drizzle-orm";
import { db, ensureDatabaseReady } from "@/db";
import { mediaItems, type MediaItemRow } from "@/db/schema";
import {
  getTmdbMediaDetail,
  getTmdbSeasonEpisodes,
  isTmdbConfigured,
  type NormalizedEpisode,
  type NormalizedMediaDetail,
  type NormalizedMediaSummary,
  type NormalizedSeasonSummary,
} from "./tmdb";
import { getCinemetaDetail, getCinemetaSeasonEpisodes } from "./cinemeta";
import { parseGenres } from "./utils";

function parseSeasonsJson(raw: string | null | undefined): NormalizedSeasonSummary[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function rowToMediaDetail(row: MediaItemRow): NormalizedMediaDetail {
  return {
    id: row.id,
    tmdbId: row.tmdbId,
    mediaType: row.mediaType,
    title: row.title,
    originalTitle: row.originalTitle,
    tagline: row.tagline,
    overview: row.overview,
    releaseYear: row.releaseYear,
    runtimeMinutes: row.runtimeMinutes,
    genres: parseGenres(row.genres),
    directorOrCreator: row.directorOrCreator,
    posterUrl: row.posterUrl,
    backdropUrl: row.backdropUrl,
    accentColor: row.accentColor,
    totalSeasons: row.totalSeasons,
    totalEpisodes: row.totalEpisodes,
    externalRating: row.externalRating,
    source: row.source,
    seasons: parseSeasonsJson(row.seasonsJson),
  };
}

export async function upsertMediaItem(
  media: Partial<NormalizedMediaDetail> & {
    id: string;
    mediaType: "movie" | "tv";
    title: string;
  }
): Promise<MediaItemRow> {
  await ensureDatabaseReady();
  const now = new Date().toISOString();

  const existing = await db
    .select()
    .from(mediaItems)
    .where(eq(mediaItems.id, media.id))
    .limit(1);

  if (existing.length > 0) {
    const current = existing[0];
    const shouldEnrich =
      (!current.posterUrl && media.posterUrl) ||
      (!current.backdropUrl && media.backdropUrl) ||
      (!current.overview && media.overview) ||
      (!current.directorOrCreator && media.directorOrCreator) ||
      (media.seasons &&
        media.seasons.length > 0 &&
        parseSeasonsJson(current.seasonsJson).length === 0);

    if (shouldEnrich) {
      await db
        .update(mediaItems)
        .set({
          posterUrl: media.posterUrl ?? current.posterUrl,
          backdropUrl: media.backdropUrl ?? current.backdropUrl,
          overview: media.overview || current.overview,
          tagline: media.tagline || current.tagline,
          directorOrCreator: media.directorOrCreator || current.directorOrCreator,
          runtimeMinutes: media.runtimeMinutes ?? current.runtimeMinutes,
          genres:
            media.genres && media.genres.length > 0
              ? JSON.stringify(media.genres)
              : current.genres,
          totalSeasons: media.totalSeasons ?? current.totalSeasons,
          totalEpisodes: media.totalEpisodes ?? current.totalEpisodes,
          externalRating: media.externalRating ?? current.externalRating,
          seasonsJson:
            media.seasons && media.seasons.length > 0
              ? JSON.stringify(media.seasons)
              : current.seasonsJson,
          source: media.source ?? current.source,
          updatedAt: now,
        })
        .where(eq(mediaItems.id, media.id));

      const updated = await db
        .select()
        .from(mediaItems)
        .where(eq(mediaItems.id, media.id))
        .limit(1);
      return updated[0];
    }

    return current;
  }

  const values = {
    id: media.id,
    tmdbId: media.tmdbId ?? null,
    mediaType: media.mediaType,
    title: media.title,
    originalTitle: media.originalTitle ?? media.title,
    tagline: media.tagline ?? "",
    overview: media.overview ?? "",
    releaseYear: media.releaseYear ?? null,
    runtimeMinutes: media.runtimeMinutes ?? null,
    genres: JSON.stringify(media.genres ?? []),
    directorOrCreator: media.directorOrCreator ?? "",
    posterUrl: media.posterUrl ?? null,
    backdropUrl: media.backdropUrl ?? null,
    accentColor: media.accentColor ?? "#2B1F16",
    totalSeasons: media.totalSeasons ?? null,
    totalEpisodes: media.totalEpisodes ?? null,
    externalRating: media.externalRating ?? null,
    seasonsJson: JSON.stringify(media.seasons ?? []),
    source: media.source ?? "cinemeta",
    updatedAt: now,
  };

  await db.insert(mediaItems).values(values).onConflictDoNothing();
  const inserted = await db
    .select()
    .from(mediaItems)
    .where(eq(mediaItems.id, media.id))
    .limit(1);
  return inserted[0] ?? (values as MediaItemRow);
}

export function parseTmdbMediaId(id: string): { mediaType: "movie" | "tv"; tmdbId: number } | null {
  const parts = id.split(":");
  if (parts.length !== 3 || parts[0] !== "tmdb") return null;
  const mediaType = parts[1];
  const tmdbId = Number.parseInt(parts[2], 10);
  if ((mediaType !== "movie" && mediaType !== "tv") || !Number.isFinite(tmdbId) || tmdbId <= 0) {
    return null;
  }
  return { mediaType, tmdbId };
}

export function parseImdbMediaId(id: string): { mediaType: "movie" | "tv"; imdbId: string } | null {
  const parts = id.split(":");
  if (parts.length !== 3 || parts[0] !== "imdb") return null;
  const mediaType = parts[1];
  const imdbId = parts[2];
  if ((mediaType !== "movie" && mediaType !== "tv") || !/^tt\d+$/.test(imdbId)) {
    return null;
  }
  return { mediaType, imdbId };
}

export async function resolveMediaDetail(id: string): Promise<NormalizedMediaDetail | null> {
  await ensureDatabaseReady();

  const existing = await db
    .select()
    .from(mediaItems)
    .where(eq(mediaItems.id, id))
    .limit(1);

  const cached = existing[0] ? rowToMediaDetail(existing[0]) : null;

  // 1. Free keyless Cinemeta / IMDb resolution
  const imdbParsed = parseImdbMediaId(id);
  if (imdbParsed) {
    const needsFetch =
      !cached ||
      !cached.overview ||
      !cached.posterUrl ||
      (imdbParsed.mediaType === "tv" && cached.seasons.length === 0);

    if (needsFetch) {
      try {
        const live = await getCinemetaDetail(imdbParsed.mediaType, imdbParsed.imdbId);
        const saved = await upsertMediaItem(live);
        const merged = rowToMediaDetail(saved);
        if (live.seasons.length > 0 && merged.seasons.length === 0) {
          merged.seasons = live.seasons;
        }
        return merged;
      } catch (err) {
        console.error(`Failed to resolve Cinemeta media ${id}:`, err);
        return cached;
      }
    }
    return cached;
  }

  // 2. Optional TMDB resolution (when TMDB_API_KEY is configured)
  const tmdbParsed = parseTmdbMediaId(id);
  const needsEnrich =
    Boolean(tmdbParsed && isTmdbConfigured()) &&
    (!cached ||
      !cached.posterUrl ||
      !cached.runtimeMinutes ||
      (cached.mediaType === "tv" && cached.seasons.length === 0));

  if (tmdbParsed && isTmdbConfigured() && needsEnrich) {
    try {
      const live = await getTmdbMediaDetail(tmdbParsed.mediaType, tmdbParsed.tmdbId);
      const saved = await upsertMediaItem(live);
      const merged = rowToMediaDetail(saved);
      if (live.seasons.length > 0 && merged.seasons.length === 0) {
        merged.seasons = live.seasons;
      }
      return merged;
    } catch {
      return cached;
    }
  }

  return cached;
}

export async function resolveSeasonEpisodes(
  mediaId: string,
  seasonNumber: number
): Promise<NormalizedEpisode[]> {
  await ensureDatabaseReady();

  // Check cached season episodes in DB first (fast & works offline)
  const rows = await db
    .select({ seasonsJson: mediaItems.seasonsJson, runtimeMinutes: mediaItems.runtimeMinutes })
    .from(mediaItems)
    .where(eq(mediaItems.id, mediaId))
    .limit(1);

  if (rows.length > 0) {
    const seasons = parseSeasonsJson(rows[0].seasonsJson);
    const season = seasons.find((s) => s.seasonNumber === seasonNumber);
    if (season?.episodes && season.episodes.length > 0) {
      return season.episodes.map((ep) => ({
        seasonNumber,
        episodeNumber: ep.episodeNumber,
        title: ep.title,
        overview: ep.overview ?? "",
        runtimeMinutes: ep.runtimeMinutes ?? rows[0].runtimeMinutes ?? 45,
        airDate: ep.airDate ?? null,
        stillUrl: ep.stillUrl ?? null,
      }));
    }
  }

  // Live free Cinemeta fetch for IMDb-based series
  const imdbParsed = parseImdbMediaId(mediaId);
  if (imdbParsed && imdbParsed.mediaType === "tv") {
    try {
      return await getCinemetaSeasonEpisodes(imdbParsed.imdbId, seasonNumber);
    } catch {
      // fall through
    }
  }

  // Optional live TMDB fetch
  const tmdbParsed = parseTmdbMediaId(mediaId);
  if (tmdbParsed && tmdbParsed.mediaType === "tv" && isTmdbConfigured()) {
    try {
      return await getTmdbSeasonEpisodes(tmdbParsed.tmdbId, seasonNumber);
    } catch {
      // fall through
    }
  }

  // Fallback placeholder slots if only count is known
  if (rows.length > 0) {
    const seasons = parseSeasonsJson(rows[0].seasonsJson);
    const season = seasons.find((s) => s.seasonNumber === seasonNumber);
    if (season) {
      return Array.from({ length: season.episodeCount }, (_, idx) => ({
        seasonNumber,
        episodeNumber: idx + 1,
        title: `Episode ${idx + 1}`,
        overview: "",
        runtimeMinutes: rows[0].runtimeMinutes ?? 45,
        airDate: null,
        stillUrl: null,
      }));
    }
  }

  return [];
}

export function summaryToRowInput(
  summary: Omit<NormalizedMediaSummary, "source"> & {
    source?: "tmdb" | "cinemeta" | "omdb" | "seed" | "custom";
  }
) {
  return {
    ...summary,
    source: summary.source ?? "cinemeta",
  };
}
