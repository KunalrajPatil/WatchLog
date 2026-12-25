import { NextResponse } from "next/server";
import { like, or } from "drizzle-orm";
import { db, ensureDatabaseReady } from "@/db";
import { mediaItems } from "@/db/schema";
import { getTmdbTrending, isTmdbConfigured, searchTmdb } from "@/lib/tmdb";
import { getCinemetaTop, searchCinemeta } from "@/lib/cinemeta";
import { isOmdbConfigured, searchOmdb } from "@/lib/omdb";
import { rowToMediaDetail } from "@/lib/media-service";

export async function GET(request: Request) {
  try {
    await ensureDatabaseReady();
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") ?? "").trim();
    const rawType = searchParams.get("type") ?? "all";
    const type: "all" | "movie" | "tv" =
      rawType === "movie" || rawType === "tv" ? rawType : "all";

    const tmdbConfigured = isTmdbConfigured();
    const omdbConfigured = isOmdbConfigured();

    // 1. Optional TMDB (if user supplies TMDB_API_KEY)
    if (tmdbConfigured) {
      try {
        const results = q ? await searchTmdb(q, type) : await getTmdbTrending(type);
        return NextResponse.json({
          results,
          source: "tmdb",
          liveApi: true,
        });
      } catch (err) {
        console.warn("TMDB unavailable, trying next provider:", err);
      }
    }

    // 2. Optional OMDb (if user supplies free OMDB_API_KEY and is searching)
    if (omdbConfigured && q) {
      try {
        const results = await searchOmdb(q, type);
        if (results.length > 0) {
          return NextResponse.json({
            results,
            source: "omdb",
            liveApi: true,
          });
        }
      } catch (err) {
        console.warn("OMDb unavailable, falling back to Cinemeta:", err);
      }
    }

    // 3. Free zero-key live default: Cinemeta (movies + TV series + posters + episodes)
    try {
      const results = q ? await searchCinemeta(q, type) : await getCinemetaTop(type);
      if (results.length > 0 || q) {
        return NextResponse.json({
          results,
          source: "cinemeta",
          liveApi: true,
        });
      }
    } catch (err) {
      console.warn("Cinemeta unavailable, falling back to local catalog:", err);
    }

    // 4. Offline local database catalog fallback
    const rows = q
      ? await db
          .select()
          .from(mediaItems)
          .where(
            or(
              like(mediaItems.title, `%${q}%`),
              like(mediaItems.originalTitle, `%${q}%`),
              like(mediaItems.directorOrCreator, `%${q}%`)
            )
          )
          .limit(30)
      : await db.select().from(mediaItems).limit(30);

    const filtered = rows
      .filter((r) => type === "all" || r.mediaType === type)
      .map((r) => {
        const d = rowToMediaDetail(r);
        return {
          id: d.id,
          tmdbId: d.tmdbId,
          mediaType: d.mediaType,
          title: d.title,
          originalTitle: d.originalTitle,
          tagline: d.tagline,
          overview: d.overview,
          releaseYear: d.releaseYear,
          runtimeMinutes: d.runtimeMinutes,
          genres: d.genres,
          directorOrCreator: d.directorOrCreator,
          posterUrl: d.posterUrl,
          backdropUrl: d.backdropUrl,
          accentColor: d.accentColor,
          totalSeasons: d.totalSeasons,
          totalEpisodes: d.totalEpisodes,
          externalRating: d.externalRating,
          source: d.source,
        };
      });

    return NextResponse.json({
      results: filtered,
      source: "catalog",
      liveApi: false,
    });
  } catch (err) {
    console.error("Media search error:", err);
    return NextResponse.json({ error: "Search failed." }, { status: 500 });
  }
}
