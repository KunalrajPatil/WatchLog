import type {
  NormalizedEpisode,
  NormalizedMediaDetail,
  NormalizedMediaSummary,
  NormalizedSeasonSummary,
} from "./tmdb";

const CINEMETA_BASE = "https://v3-cinemeta.strem.io";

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

function accentForId(seed: string): string {
  const n = seed.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return POSTER_ACCENTS[Math.abs(n) % POSTER_ACCENTS.length];
}

function parseYear(raw: string | number | undefined | null): number | null {
  if (raw === undefined || raw === null) return null;
  const match = String(raw).match(/\d{4}/);
  if (!match) return null;
  const yr = Number.parseInt(match[0], 10);
  return Number.isFinite(yr) ? yr : null;
}

function parseRuntime(raw: string | undefined | null): number | null {
  if (!raw) return null;
  const match = String(raw).match(/\d+/);
  if (!match) return null;
  const mins = Number.parseInt(match[0], 10);
  return Number.isFinite(mins) && mins > 0 ? mins : null;
}

function parseRating(raw: string | number | undefined | null): number | null {
  if (raw === undefined || raw === null || raw === "") return null;
  const num = Number.parseFloat(String(raw));
  return Number.isFinite(num) && num > 0 ? Math.round(num * 10) / 10 : null;
}

function upgradePoster(imdbId: string, rawPoster?: string | null): string | null {
  if (imdbId.startsWith("tt")) {
    return `https://images.metahub.space/poster/medium/${imdbId}/img`;
  }
  return rawPoster ?? null;
}

function upgradeBackdrop(imdbId: string, rawBg?: string | null): string | null {
  if (rawBg) return rawBg;
  if (imdbId.startsWith("tt")) {
    return `https://images.metahub.space/background/medium/${imdbId}/img`;
  }
  return null;
}

interface CinemetaMetaItem {
  id: string;
  imdb_id?: string;
  type: "movie" | "series";
  name: string;
  releaseInfo?: string;
  year?: string;
  runtime?: string;
  genres?: string[];
  genre?: string[];
  director?: string[] | string;
  description?: string;
  poster?: string;
  background?: string;
  imdbRating?: string | number;
  videos?: {
    id: string;
    name?: string;
    title?: string;
    season?: number;
    episode?: number;
    number?: number;
    overview?: string;
    description?: string;
    released?: string;
    firstAired?: string;
    thumbnail?: string;
  }[];
}

function toDirectorString(director: string[] | string | undefined): string {
  if (!director) return "";
  if (Array.isArray(director)) return director.join(", ");
  return director;
}

function normalizeSummary(item: CinemetaMetaItem): NormalizedMediaSummary | null {
  const imdbId = item.imdb_id ?? item.id;
  if (!imdbId || !item.name) return null;
  const mediaType: "movie" | "tv" = item.type === "series" ? "tv" : "movie";

  return {
    id: `imdb:${mediaType}:${imdbId}`,
    tmdbId: null,
    mediaType,
    title: item.name,
    originalTitle: item.name,
    tagline: "",
    overview: item.description ?? "",
    releaseYear: parseYear(item.releaseInfo ?? item.year),
    runtimeMinutes: parseRuntime(item.runtime),
    genres: item.genres ?? item.genre ?? [],
    directorOrCreator: toDirectorString(item.director),
    posterUrl: upgradePoster(imdbId, item.poster),
    backdropUrl: upgradeBackdrop(imdbId, item.background),
    accentColor: accentForId(imdbId),
    totalSeasons: null,
    totalEpisodes: null,
    externalRating: parseRating(item.imdbRating),
    source: "cinemeta",
  };
}

async function fetchCinemeta<T>(path: string): Promise<T> {
  const res = await fetch(`${CINEMETA_BASE}${path}`, {
    headers: { Accept: "application/json" },
    next: { revalidate: 3600 },
  });
  if (!res.ok) {
    throw new Error(`Cinemeta request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

export async function searchCinemeta(
  query: string,
  type: "all" | "movie" | "tv" = "all"
): Promise<NormalizedMediaSummary[]> {
  const encoded = encodeURIComponent(query.trim());
  const requests: Promise<{ metas?: CinemetaMetaItem[] }>[] = [];

  if (type === "all" || type === "movie") {
    requests.push(fetchCinemeta(`/catalog/movie/top/search=${encoded}.json`));
  }
  if (type === "all" || type === "tv") {
    requests.push(fetchCinemeta(`/catalog/series/top/search=${encoded}.json`));
  }

  const responses = await Promise.allSettled(requests);
  const lists: NormalizedMediaSummary[][] = [];
  for (const r of responses) {
    if (r.status === "fulfilled") {
      lists.push(
        (r.value.metas ?? [])
          .map(normalizeSummary)
          .filter((x): x is NormalizedMediaSummary => x !== null)
      );
    }
  }

  // Interleave movies and series cleanly when searching "all"
  if (lists.length === 2) {
    const merged: NormalizedMediaSummary[] = [];
    const maxLen = Math.max(lists[0].length, lists[1].length);
    for (let i = 0; i < maxLen; i++) {
      if (lists[0][i]) merged.push(lists[0][i]);
      if (lists[1][i]) merged.push(lists[1][i]);
    }
    return merged.slice(0, 24);
  }

  return (lists[0] ?? []).slice(0, 24);
}

export async function getCinemetaTop(
  type: "all" | "movie" | "tv" = "all"
): Promise<NormalizedMediaSummary[]> {
  const requests: Promise<{ metas?: CinemetaMetaItem[] }>[] = [];
  if (type === "all" || type === "movie") {
    requests.push(fetchCinemeta(`/catalog/movie/top.json`));
  }
  if (type === "all" || type === "tv") {
    requests.push(fetchCinemeta(`/catalog/series/top.json`));
  }

  const responses = await Promise.allSettled(requests);
  const lists: NormalizedMediaSummary[][] = [];
  for (const r of responses) {
    if (r.status === "fulfilled") {
      lists.push(
        (r.value.metas ?? [])
          .map(normalizeSummary)
          .filter((x): x is NormalizedMediaSummary => x !== null)
          .slice(0, 12)
      );
    }
  }

  if (lists.length === 2) {
    const merged: NormalizedMediaSummary[] = [];
    const maxLen = Math.max(lists[0].length, lists[1].length);
    for (let i = 0; i < maxLen; i++) {
      if (lists[0][i]) merged.push(lists[0][i]);
      if (lists[1][i]) merged.push(lists[1][i]);
    }
    return merged.slice(0, 20);
  }

  return (lists[0] ?? []).slice(0, 20);
}

export async function getCinemetaDetail(
  mediaType: "movie" | "tv",
  imdbId: string
): Promise<NormalizedMediaDetail> {
  const pathType = mediaType === "tv" ? "series" : "movie";
  const data = await fetchCinemeta<{ meta?: CinemetaMetaItem }>(
    `/meta/${pathType}/${encodeURIComponent(imdbId)}.json`
  );
  const meta = data.meta;
  if (!meta) {
    throw new Error(`Title ${imdbId} not found in Cinemeta`);
  }

  const avgRuntime = parseRuntime(meta.runtime) ?? (mediaType === "tv" ? 45 : 110);
  const seasonMap = new Map<number, NormalizedEpisode[]>();

  if (mediaType === "tv" && Array.isArray(meta.videos)) {
    for (const v of meta.videos) {
      const seasonNum = v.season ?? 0;
      const epNum = v.episode ?? v.number ?? 0;
      if (seasonNum <= 0 || epNum <= 0) continue;

      const list = seasonMap.get(seasonNum) ?? [];
      list.push({
        seasonNumber: seasonNum,
        episodeNumber: epNum,
        title: v.name || v.title || `Episode ${epNum}`,
        overview: v.overview || v.description || "",
        runtimeMinutes: avgRuntime,
        airDate: (v.released || v.firstAired || "").slice(0, 10) || null,
        stillUrl: v.thumbnail || null,
      });
      seasonMap.set(seasonNum, list);
    }
  }

  const seasons: NormalizedSeasonSummary[] = Array.from(seasonMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([seasonNumber, eps]) => {
      const sorted = eps.sort((a, b) => a.episodeNumber - b.episodeNumber);
      return {
        seasonNumber,
        name: `Season ${seasonNumber}`,
        episodeCount: sorted.length,
        episodes: sorted,
      };
    });

  const totalEpisodes = seasons.reduce((acc, s) => acc + s.episodeCount, 0);

  return {
    id: `imdb:${mediaType}:${imdbId}`,
    tmdbId: null,
    mediaType,
    title: meta.name,
    originalTitle: meta.name,
    tagline: "",
    overview: meta.description ?? "",
    releaseYear: parseYear(meta.releaseInfo ?? meta.year),
    runtimeMinutes: avgRuntime,
    genres: meta.genres ?? meta.genre ?? [],
    directorOrCreator: toDirectorString(meta.director),
    posterUrl: upgradePoster(imdbId, meta.poster),
    backdropUrl: upgradeBackdrop(imdbId, meta.background),
    accentColor: accentForId(imdbId),
    totalSeasons: mediaType === "tv" ? seasons.length || null : null,
    totalEpisodes: mediaType === "tv" ? totalEpisodes || null : null,
    externalRating: parseRating(meta.imdbRating),
    source: "cinemeta",
    seasons,
  };
}

export async function getCinemetaSeasonEpisodes(
  imdbId: string,
  seasonNumber: number
): Promise<NormalizedEpisode[]> {
  const detail = await getCinemetaDetail("tv", imdbId);
  const season = detail.seasons.find((s) => s.seasonNumber === seasonNumber);
  return season?.episodes ?? [];
}
