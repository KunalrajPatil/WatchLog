import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { and, eq } from "drizzle-orm";
import { db, ensureDatabaseReady } from "@/db";
import { episodeLogs, mediaItems, watchLogs } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { upsertMediaItem } from "@/lib/media-service";
import { bulkSeasonSchema } from "@/lib/validation";
import { todayIsoDate } from "@/lib/utils";

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    await ensureDatabaseReady();
    const body = await request.json().catch(() => null);
    const parsed = bulkSeasonSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid season payload." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.media) {
      await upsertMediaItem({
        ...data.media,
        originalTitle: data.media.originalTitle ?? data.media.title,
      });
    }

    const now = new Date().toISOString();

    if (data.watched) {
      for (const ep of data.episodes) {
        await db
          .insert(episodeLogs)
          .values({
            id: `ep_${randomUUID()}`,
            userId: user.id,
            mediaId: data.mediaId,
            seasonNumber: data.seasonNumber,
            episodeNumber: ep.episodeNumber,
            episodeTitle: ep.episodeTitle ?? `Episode ${ep.episodeNumber}`,
            runtimeMinutes: ep.runtimeMinutes ?? 45,
            rating: null,
            watchedAt: now,
          })
          .onConflictDoNothing();
      }
    } else {
      await db
        .delete(episodeLogs)
        .where(
          and(
            eq(episodeLogs.userId, user.id),
            eq(episodeLogs.mediaId, data.mediaId),
            eq(episodeLogs.seasonNumber, data.seasonNumber)
          )
        );
    }

    const allWatched = await db
      .select({
        seasonNumber: episodeLogs.seasonNumber,
        episodeNumber: episodeLogs.episodeNumber,
        episodeTitle: episodeLogs.episodeTitle,
        rating: episodeLogs.rating,
        watchedAt: episodeLogs.watchedAt,
      })
      .from(episodeLogs)
      .where(and(eq(episodeLogs.userId, user.id), eq(episodeLogs.mediaId, data.mediaId)));

    const [mediaRow] = await db
      .select({ totalEpisodes: mediaItems.totalEpisodes })
      .from(mediaItems)
      .where(eq(mediaItems.id, data.mediaId))
      .limit(1);

    const [existingLog] = await db
      .select()
      .from(watchLogs)
      .where(and(eq(watchLogs.userId, user.id), eq(watchLogs.mediaId, data.mediaId)))
      .limit(1);

    const completedAll =
      Boolean(mediaRow?.totalEpisodes && allWatched.length >= mediaRow.totalEpisodes);

    if (allWatched.length > 0 && !existingLog) {
      await db.insert(watchLogs).values({
        id: `log_${randomUUID()}`,
        userId: user.id,
        mediaId: data.mediaId,
        status: completedAll ? "watched" : "watching",
        rating: null,
        review: null,
        isSpoiler: false,
        isFavorite: false,
        rewatchCount: 0,
        watchedAt: todayIsoDate(),
        createdAt: now,
        updatedAt: now,
      });
    } else if (existingLog && data.watched) {
      await db
        .update(watchLogs)
        .set({
          status: completedAll ? "watched" : existingLog.status === "watchlist" ? "watching" : existingLog.status,
          watchedAt: todayIsoDate(),
          updatedAt: now,
        })
        .where(eq(watchLogs.id, existingLog.id));
    }

    const [updatedLog] = await db
      .select()
      .from(watchLogs)
      .where(and(eq(watchLogs.userId, user.id), eq(watchLogs.mediaId, data.mediaId)))
      .limit(1);

    return NextResponse.json({
      watchedEpisodes: allWatched,
      userLog: updatedLog ?? null,
    });
  } catch (err) {
    console.error("Bulk season toggle error:", err);
    return NextResponse.json({ error: "Could not update season." }, { status: 500 });
  }
}
