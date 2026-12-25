import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { and, desc, eq } from "drizzle-orm";
import { db, ensureDatabaseReady } from "@/db";
import { episodeLogs, mediaItems, watchLogs } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { upsertMediaItem } from "@/lib/media-service";
import { upsertLogSchema } from "@/lib/validation";
import { parseGenres, todayIsoDate } from "@/lib/utils";

export async function GET(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    await ensureDatabaseReady();
    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get("status") ?? "all";
    const typeFilter = searchParams.get("type") ?? "all";
    const search = (searchParams.get("q") ?? "").trim().toLowerCase();

    const rows = await db
      .select({
        log: watchLogs,
        media: mediaItems,
      })
      .from(watchLogs)
      .innerJoin(mediaItems, eq(watchLogs.mediaId, mediaItems.id))
      .where(eq(watchLogs.userId, user.id))
      .orderBy(desc(watchLogs.watchedAt), desc(watchLogs.updatedAt));

    const userEpisodes = await db
      .select({
        mediaId: episodeLogs.mediaId,
        runtimeMinutes: episodeLogs.runtimeMinutes,
      })
      .from(episodeLogs)
      .where(eq(episodeLogs.userId, user.id));

    const epCountMap = new Map<string, number>();
    for (const ep of userEpisodes) {
      epCountMap.set(ep.mediaId, (epCountMap.get(ep.mediaId) ?? 0) + 1);
    }

    const items = rows
      .filter(({ log, media }) => {
        if (statusFilter !== "all" && log.status !== statusFilter) return false;
        if (typeFilter !== "all" && media.mediaType !== typeFilter) return false;
        if (search && !media.title.toLowerCase().includes(search)) return false;
        return true;
      })
      .map(({ log, media }) => ({
        ...log,
        episodeCount: epCountMap.get(media.id) ?? 0,
        media: {
          ...media,
          genres: parseGenres(media.genres),
        },
      }));

    return NextResponse.json({ logs: items });
  } catch (err) {
    console.error("Logs GET error:", err);
    return NextResponse.json({ error: "Could not load your watchlog." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    await ensureDatabaseReady();
    const body = await request.json().catch(() => null);
    const parsed = upsertLogSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid log entry." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.media) {
      await upsertMediaItem({
        ...data.media,
        originalTitle: data.media.originalTitle ?? data.media.title,
      });
    } else {
      const [exists] = await db
        .select({ id: mediaItems.id })
        .from(mediaItems)
        .where(eq(mediaItems.id, data.mediaId))
        .limit(1);
      if (!exists) {
        return NextResponse.json(
          { error: "Title metadata missing. Please search and open the title again." },
          { status: 400 }
        );
      }
    }

    const now = new Date().toISOString();
    const watchedAt = data.watchedAt ?? todayIsoDate();

    const [existing] = await db
      .select()
      .from(watchLogs)
      .where(and(eq(watchLogs.userId, user.id), eq(watchLogs.mediaId, data.mediaId)))
      .limit(1);

    if (existing) {
      await db
        .update(watchLogs)
        .set({
          status: data.status,
          rating: data.rating !== undefined ? data.rating : existing.rating,
          review: data.review !== undefined ? data.review : existing.review,
          isSpoiler: data.isSpoiler ?? existing.isSpoiler,
          isFavorite: data.isFavorite ?? existing.isFavorite,
          rewatchCount: data.rewatchCount ?? existing.rewatchCount,
          watchedAt,
          updatedAt: now,
        })
        .where(eq(watchLogs.id, existing.id));

      const [updated] = await db
        .select()
        .from(watchLogs)
        .where(eq(watchLogs.id, existing.id))
        .limit(1);
      return NextResponse.json({ log: updated });
    }

    const id = `log_${randomUUID()}`;
    await db.insert(watchLogs).values({
      id,
      userId: user.id,
      mediaId: data.mediaId,
      status: data.status,
      rating: data.rating ?? null,
      review: data.review ?? null,
      isSpoiler: data.isSpoiler ?? false,
      isFavorite: data.isFavorite ?? false,
      rewatchCount: data.rewatchCount ?? 0,
      watchedAt,
      createdAt: now,
      updatedAt: now,
    });

    const [created] = await db
      .select()
      .from(watchLogs)
      .where(eq(watchLogs.id, id))
      .limit(1);

    return NextResponse.json({ log: created }, { status: 201 });
  } catch (err) {
    console.error("Logs POST error:", err);
    return NextResponse.json({ error: "Could not save watch log." }, { status: 500 });
  }
}
