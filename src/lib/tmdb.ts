import { SEED_MEDIA, type SeasonDef } from "@/db/seed-data";

const TMDB_BASE = "https://api.themoviedb.org/3";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

const POSTER_ACCENTS = [
  "#6B421E",
  "#6C1D25",
  "#24433B",
  "#1B324A",
  "#6B2E4E",
  "#214650",
  "#3D2352",
  "#5C2122",
  "#4C3414",
  "#263B59",
];

export interface NormalizedMediaSummary {
  id: string;
  tmdbId: number | null;
  mediaType: "movie" | "tv";
  title: string;
  originalTitle: string;
  tagline: string;
  overview: string;
  releaseYear: number | null;
  runtimeMinutes: number | null;
  genres: string[];
  directorOrCreator: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  accentColor: string;
  totalSeasons: number | null;
  totalEpisodes: number | null;
  externalRating: number | null;
  source: "tmdb" | "cinemeta" | "omdb" | "seed" | "custom";
}

export interface NormalizedEpisode {
  seasonNumber: number;
  episodeNumber: number;
  title: string;
  overview: string;
  runtimeMinutes: number | null;
  airDate: string | null;
  stillUrl: string | null;
}

export interface NormalizedSeasonSummary {
  seasonNumber: number;
  name: string;
  episodeCount: number;
  airDate?: string | null;
  episodes?: NormalizedEpisode[];
}

export interface NormalizedMediaDetail extends NormalizedMediaSummary {
  seasons: NormalizedSeasonSummary[];
}

export function isTmdbConfigured(): boolean {
  const key = process.env.TMDB_API_KEY?.trim();
  return Boolean(key && key.length > 8);
}

function accentForId(seed: number | string): string {
  const n = typeof seed === "number" ? seed : seed.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return POSTER_ACCENTS[Math.abs(n) % POSTER_ACCENTS.length];
}

function imageUrl(path: string | null | undefined, size: "w500" | "w780" | "w1280" = "w500"): string | null {
  if (!path) return null;
  return `${TMDB_IMAGE_BASE}/${size}${path}`;
}

function parseYear(dateStr: string | null | undefined): number | null {
  if (!dateStr || dateStr.length < 4) return null;
  const yr = Number.parseInt(dateStr.slice(0, 4), 10);
  return Number.isFinite(yr) ? yr : null;
}

async function tmdbFetch<T>(
  endpoint: string,
  params: Record<string, string | number> = {}
): Promise<T> {
  const key = process.env.TMDB_API_KEY?.trim();
  if (!key) {
    throw new Error("TMDB_API_KEY is not configured");
  }

  const isBearer = key.startsWith("eyJ") || key.length > 48;
  const url = new URL(`${TMDB_BASE}${endpoint}`);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, String(v));
  }
  if (!isBearer) {
    url.searchParams.set("api_key", key);
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (isBearer) {
    headers.Authorization = `Bearer ${key}`;
  }

  const response = await fetch(url.toString(), {
    headers,
    next: { revalidate: 3600 },
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`TMDB request failed (${response.status}): ${body.slice(0, 200)}`);
  }

  return (await response.json()) as T;
}

const TMDB_GENRE_MAP: Record<number, string> = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  36: "History",
  27: "Horror",
  10402: "Music",
  9648: "Mystery",
  10749: "Romance",
  878: "Sci-Fi",
  53: "Thriller",
  10752: "War",
  37: "Western",
  10759: "Action & Adventure",
  10765: "Sci-Fi & Fantasy",
  10768: "War & Politics",
};

interface TmdbListItem {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  genre_ids?: number[];
  vote_average?: number;
}

function normalizeListItem(item: TmdbListItem, forcedType?: "movie" | "tv"): NormalizedMediaSummary | null {
  const mediaType = forcedType ?? (item.media_type === "movie" || item.media_type === "tv" ? item.media_type : null);
  if (!mediaType) return null;

  const title = (mediaType === "movie" ? item.title : item.name) ?? item.original_title ?? item.original_name ?? "Untitled";
  const genres = (item.genre_ids ?? []).map((id) => TMDB_GENRE_MAP[id]).filter(Boolean);

  return {
    id: `tmdb:${mediaType}:${item.id}`,
    tmdbId: item.id,
    mediaType,
    title,
    originalTitle: (mediaType === "movie" ? item.original_title : item.original_name) ?? title,
    tagline: "",
    overview: item.overview ?? "",
    releaseYear: parseYear(mediaType === "movie" ? item.release_date : item.first_air_date),
    runtimeMinutes: null,
    genres,
    directorOrCreator: "",
    posterUrl: imageUrl(item.poster_path, "w500"),
    backdropUrl: imageUrl(item.backdrop_path, "w1280"),
    accentColor: accentForId(item.id),
    totalSeasons: null,
    totalEpisodes: null,
    externalRating:
      typeof item.vote_average === "number" && item.vote_average > 0
        ? Math.round(item.vote_average * 10) / 10
        : null,
    source: "tmdb",
  };
}

export async function searchTmdb(
  query: string,
  type: "all" | "movie" | "tv" = "all"
): Promise<NormalizedMediaSummary[]> {
  const endpoint =
    type === "movie" ? "/search/movie" : type === "tv" ? "/search/tv" : "/search/multi";

  const data = await tmdbFetch<{ results?: TmdbListItem[] }>(endpoint, {
    query,
    include_adult: "false",
    language: "en-US",
    page: 1,
  });

  const forcedType = type === "all" ? undefined : type;
  return (data.results ?? [])
    .map((item) => normalizeListItem(item, forcedType))
    .filter((item): item is NormalizedMediaSummary => item !== null)
    .slice(0, 24);
}

export async function getTmdbTrending(
  type: "all" | "movie" | "tv" = "all"
): Promise<NormalizedMediaSummary[]> {
  const data = await tmdbFetch<{ results?: TmdbListItem[] }>(`/trending/${type}/week`, {
    language: "en-US",
  });
  const forcedType = type === "all" ? undefined : type;
  return (data.results ?? [])
    .map((item) => normalizeListItem(item, forcedType))
    .filter((item): item is NormalizedMediaSummary => item !== null)
    .slice(0, 12);
}

interface TmdbMovieDetail {
  id: number;
  title: string;
  original_title?: string;
  tagline?: string;
  overview?: string;
  release_date?: string;
  runtime?: number | null;
  genres?: { id: number; name: string }[];
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  credits?: { crew?: { job?: string; name?: string }[] };
}

interface TmdbTvDetail {
  id: number;
  name: string;
  original_name?: string;
  tagline?: string;
  overview?: string;
  first_air_date?: string;
  episode_run_time?: number[];
  genres?: { id: number; name: string }[];
  created_by?: { name: string }[];
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  number_of_seasons?: number;
  number_of_episodes?: number;
  seasons?: {
    season_number: number;
    name: string;
    episode_count: number;
    air_date?: string | null;
  }[];
}

export async function getTmdbMediaDetail(
  mediaType: "movie" | "tv",
  tmdbId: number
): Promise<NormalizedMediaDetail> {
  if (mediaType === "movie") {
    const d = await tmdbFetch<TmdbMovieDetail>(`/movie/${tmdbId}`, {
      append_to_response: "credits",
      language: "en-US",
    });
    const director =
      d.credits?.crew?.find((c) => c.job === "Director")?.name ?? "";

    return {
      id: `tmdb:movie:${d.id}`,
      tmdbId: d.id,
      mediaType: "movie",
      title: d.title,
      originalTitle: d.original_title ?? d.title,
      tagline: d.tagline ?? "",
      overview: d.overview ?? "",
      releaseYear: parseYear(d.release_date),
      runtimeMinutes: d.runtime ?? null,
      genres: (d.genres ?? []).map((g) => g.name),
      directorOrCreator: director,
      posterUrl: imageUrl(d.poster_path, "w500"),
      backdropUrl: imageUrl(d.backdrop_path, "w1280"),
      accentColor: accentForId(d.id),
      totalSeasons: null,
      totalEpisodes: null,
      externalRating:
        typeof d.vote_average === "number" && d.vote_average > 0
          ? Math.round(d.vote_average * 10) / 10
          : null,
      source: "tmdb",
      seasons: [],
    };
  }

  const d = await tmdbFetch<TmdbTvDetail>(`/tv/${tmdbId}`, {
    language: "en-US",
  });
  const avgRuntime =
    d.episode_run_time && d.episode_run_time.length > 0
      ? Math.round(d.episode_run_time.reduce((a, b) => a + b, 0) / d.episode_run_time.length)
      : 45;
  const creators = (d.created_by ?? []).map((c) => c.name).join(", ");
  const seasons: NormalizedSeasonSummary[] = (d.seasons ?? [])
    .filter((s) => s.season_number > 0 && s.episode_count > 0)
    .map((s) => ({
      seasonNumber: s.season_number,
      name: s.name,
      episodeCount: s.episode_count,
      airDate: s.air_date ?? null,
    }));

  return {
    id: `tmdb:tv:${d.id}`,
    tmdbId: d.id,
    mediaType: "tv",
    title: d.name,
    originalTitle: d.original_name ?? d.name,
    tagline: d.tagline ?? "",
    overview: d.overview ?? "",
    releaseYear: parseYear(d.first_air_date),
    runtimeMinutes: avgRuntime,
    genres: (d.genres ?? []).map((g) => g.name),
    directorOrCreator: creators,
    posterUrl: imageUrl(d.poster_path, "w500"),
    backdropUrl: imageUrl(d.backdrop_path, "w1280"),
    accentColor: accentForId(d.id),
    totalSeasons: d.number_of_seasons ?? seasons.length,
    totalEpisodes: d.number_of_episodes ?? seasons.reduce((acc, s) => acc + s.episodeCount, 0),
    externalRating:
      typeof d.vote_average === "number" && d.vote_average > 0
        ? Math.round(d.vote_average * 10) / 10
        : null,
    source: "tmdb",
    seasons,
  };
}

interface TmdbSeasonResponse {
  season_number: number;
  name: string;
  episodes?: {
    episode_number: number;
    name: string;
    overview?: string;
    runtime?: number | null;
    air_date?: string | null;
    still_path?: string | null;
  }[];
}

export async function getTmdbSeasonEpisodes(
  tmdbId: number,
  seasonNumber: number
): Promise<NormalizedEpisode[]> {
  const data = await tmdbFetch<TmdbSeasonResponse>(`/tv/${tmdbId}/season/${seasonNumber}`, {
    language: "en-US",
  });
  return (data.episodes ?? []).map((ep) => ({
    seasonNumber,
    episodeNumber: ep.episode_number,
    title: ep.name || `Episode ${ep.episode_number}`,
    overview: ep.overview ?? "",
    runtimeMinutes: ep.runtime ?? null,
    airDate: ep.air_date ?? null,
    stillUrl: imageUrl(ep.still_path, "w500"),
  }));
}

export function seedToNormalized(item: (typeof SEED_MEDIA)[number]): NormalizedMediaDetail {
  return {
    id: item.id,
    tmdbId: item.tmdbId,
    mediaType: item.mediaType,
    title: item.title,
    originalTitle: item.originalTitle,
    tagline: item.tagline,
    overview: item.overview,
    releaseYear: item.releaseYear,
    runtimeMinutes: item.runtimeMinutes,
    genres: item.genres,
    directorOrCreator: item.directorOrCreator,
    posterUrl: null,
    backdropUrl: null,
    accentColor: item.accentColor,
    totalSeasons: item.totalSeasons ?? null,
    totalEpisodes: item.totalEpisodes ?? null,
    externalRating: item.externalRating,
    source: "seed",
    seasons: (item.seasons ?? []).map((s: SeasonDef) => ({
      seasonNumber: s.seasonNumber,
      name: s.name,
      episodeCount: s.episodeCount,
      episodes: s.episodes.map((ep) => ({
        seasonNumber: s.seasonNumber,
        episodeNumber: ep.episodeNumber,
        title: ep.title,
        overview: "",
        runtimeMinutes: ep.runtimeMinutes,
        airDate: ep.airDate ?? null,
        stillUrl: null,
      })),
    })),
  };
}
