import type { NormalizedMediaSummary } from "./tmdb";

const OMDB_BASE = "https://www.omdbapi.com/";

const POSTER_ACCENTS = ["#6B421E", "#6C1D25", "#24433B", "#1B324A", "#6B2E4E"];

function accentForId(seed: string): string {
  const n = seed.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return POSTER_ACCENTS[Math.abs(n) % POSTER_ACCENTS.length];
}

export function isOmdbConfigured(): boolean {
  const key = process.env.OMDB_API_KEY?.trim();
  return Boolean(key && key.length >= 6);
}

interface OmdbSearchHit {
  imdbID: string;
  Title: string;
  Year: string;
  Type: string;
  Poster: string;
}

export async function searchOmdb(
  query: string,
  type: "all" | "movie" | "tv" = "all"
): Promise<NormalizedMediaSummary[]> {
  const key = process.env.OMDB_API_KEY?.trim();
  if (!key) throw new Error("OMDB_API_KEY is not configured");

  const url = new URL(OMDB_BASE);
  url.searchParams.set("apikey", key);
  url.searchParams.set("s", query.trim());
  if (type === "movie") url.searchParams.set("type", "movie");
  if (type === "tv") url.searchParams.set("type", "series");

  const res = await fetch(url.toString(), { next: { revalidate: 3600 } });
  if (!res.ok) throw new Error(`OMDb request failed (${res.status})`);
  const data = (await res.json()) as {
    Response: string;
    Search?: OmdbSearchHit[];
  };
  if (data.Response !== "True" || !Array.isArray(data.Search)) {
    return [];
  }

  return data.Search.filter((item) => item.Type === "movie" || item.Type === "series").map(
    (item) => {
      const mediaType: "movie" | "tv" = item.Type === "series" ? "tv" : "movie";
      const yrMatch = item.Year.match(/\d{4}/);
      return {
        id: `imdb:${mediaType}:${item.imdbID}`,
        tmdbId: null,
        mediaType,
        title: item.Title,
        originalTitle: item.Title,
        tagline: "",
        overview: "",
        releaseYear: yrMatch ? Number.parseInt(yrMatch[0], 10) : null,
        runtimeMinutes: null,
        genres: [],
        directorOrCreator: "",
        posterUrl: item.Poster && item.Poster !== "N/A" ? item.Poster : null,
        backdropUrl: `https://images.metahub.space/background/medium/${item.imdbID}/img`,
        accentColor: accentForId(item.imdbID),
        totalSeasons: null,
        totalEpisodes: null,
        externalRating: null,
        source: "omdb",
      };
    }
  );
}
