import { NextResponse } from "next/server";
import { resolveSeasonEpisodes } from "@/lib/media-service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string; seasonNumber: string }> }
) {
  try {
    const { id: rawId, seasonNumber: rawSeason } = await context.params;
    const mediaId = decodeURIComponent(rawId);
    const seasonNumber = Number.parseInt(rawSeason, 10);

    if (!Number.isFinite(seasonNumber) || seasonNumber < 0) {
      return NextResponse.json({ error: "Invalid season number." }, { status: 400 });
    }

    const episodes = await resolveSeasonEpisodes(mediaId, seasonNumber);
    return NextResponse.json({ seasonNumber, episodes });
  } catch (err) {
    console.error("Season fetch error:", err);
    return NextResponse.json({ error: "Could not load episodes." }, { status: 500 });
  }
}
