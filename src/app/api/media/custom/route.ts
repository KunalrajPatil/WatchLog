import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getSessionUser } from "@/lib/auth";
import { customMediaSchema } from "@/lib/validation";
import { upsertMediaItem } from "@/lib/media-service";

const CUSTOM_ACCENTS = ["#6B2E4E", "#24433B", "#1B324A", "#6B421E", "#5C2122"];

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = customMediaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid title details." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const id = `custom:${randomUUID()}`;
    const accentColor = CUSTOM_ACCENTS[Math.floor(Math.random() * CUSTOM_ACCENTS.length)];

    const seasons =
      data.mediaType === "tv" && data.totalSeasons && data.totalSeasons > 0
        ? Array.from({ length: data.totalSeasons }, (_, idx) => {
            const perSeason = data.totalEpisodes
              ? Math.max(1, Math.round(data.totalEpisodes / data.totalSeasons!))
              : 10;
            return {
              seasonNumber: idx + 1,
              name: `Season ${idx + 1}`,
              episodeCount: perSeason,
            };
          })
        : [];

    const created = await upsertMediaItem({
      id,
      tmdbId: null,
      mediaType: data.mediaType,
      title: data.title,
      originalTitle: data.title,
      tagline: "",
      overview: data.overview ?? "",
      releaseYear: data.releaseYear ?? null,
      runtimeMinutes: data.runtimeMinutes ?? (data.mediaType === "tv" ? 45 : 110),
      genres: data.genres ?? [],
      directorOrCreator: data.directorOrCreator ?? "",
      posterUrl: null,
      backdropUrl: null,
      accentColor,
      totalSeasons: data.mediaType === "tv" ? data.totalSeasons ?? null : null,
      totalEpisodes: data.mediaType === "tv" ? data.totalEpisodes ?? null : null,
      externalRating: null,
      seasons,
      source: "custom",
    });

    return NextResponse.json({ media: created }, { status: 201 });
  } catch (err) {
    console.error("Custom media error:", err);
    return NextResponse.json({ error: "Could not add custom title." }, { status: 500 });
  }
}
