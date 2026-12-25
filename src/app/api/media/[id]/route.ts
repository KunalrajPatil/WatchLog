import { NextResponse } from "next/server";
import { and, desc, eq, inArray, ne } from "drizzle-orm";
import { db, ensureDatabaseReady } from "@/db";
import { episodeLogs, groupMembers, users, watchLogs } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { resolveMediaDetail } from "@/lib/media-service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDatabaseReady();
    const { id: rawId } = await context.params;
    const mediaId = decodeURIComponent(rawId);

    const media = await resolveMediaDetail(mediaId);
    if (!media) {
      return NextResponse.json({ error: "Title not found." }, { status: 404 });
    }

    const user = await getSessionUser();
    let userLog = null;
    let watchedEpisodes: {
      seasonNumber: number;
      episodeNumber: number;
      episodeTitle: string | null;
      rating: number | null;
      watchedAt: string;
    }[] = [];
    let friendLogs: {
      userId: string;
      name: string;
      username: string;
      avatarColor: string;
      status: string;
      rating: number | null;
      review: string | null;
      isSpoiler: boolean;
      watchedAt: string;
      episodeCount: number;
    }[] = [];

    if (user) {
      const [existingLog] = await db
        .select()
        .from(watchLogs)
        .where(and(eq(watchLogs.userId, user.id), eq(watchLogs.mediaId, mediaId)))
        .limit(1);
      userLog = existingLog ?? null;

      watchedEpisodes = await db
        .select({
          seasonNumber: episodeLogs.seasonNumber,
          episodeNumber: episodeLogs.episodeNumber,
          episodeTitle: episodeLogs.episodeTitle,
          rating: episodeLogs.rating,
          watchedAt: episodeLogs.watchedAt,
        })
        .from(episodeLogs)
        .where(and(eq(episodeLogs.userId, user.id), eq(episodeLogs.mediaId, mediaId)));

      // Show ratings & reviews from friends sharing any group with the user
      const myGroups = await db
        .select({ groupId: groupMembers.groupId })
        .from(groupMembers)
        .where(eq(groupMembers.userId, user.id));

      if (myGroups.length > 0) {
        const peerIdsRows = await db
          .select({ userId: groupMembers.userId })
          .from(groupMembers)
          .where(
            and(
              inArray(
                groupMembers.groupId,
                myGroups.map((g) => g.groupId)
              ),
              ne(groupMembers.userId, user.id)
            )
          );

        const uniquePeerIds = Array.from(new Set(peerIdsRows.map((p) => p.userId)));
        if (uniquePeerIds.length > 0) {
          const rows = await db
            .select({
              userId: users.id,
              name: users.name,
              username: users.username,
              avatarColor: users.avatarColor,
              status: watchLogs.status,
              rating: watchLogs.rating,
              review: watchLogs.review,
              isSpoiler: watchLogs.isSpoiler,
              watchedAt: watchLogs.watchedAt,
            })
            .from(watchLogs)
            .innerJoin(users, eq(watchLogs.userId, users.id))
            .where(
              and(
                eq(watchLogs.mediaId, mediaId),
                inArray(watchLogs.userId, uniquePeerIds)
              )
            )
            .orderBy(desc(watchLogs.watchedAt));

          const epCounts = await db
            .select({ userId: episodeLogs.userId })
            .from(episodeLogs)
            .where(
              and(
                eq(episodeLogs.mediaId, mediaId),
                inArray(episodeLogs.userId, uniquePeerIds)
              )
            );
          const countMap = new Map<string, number>();
          for (const ec of epCounts) {
            countMap.set(ec.userId, (countMap.get(ec.userId) ?? 0) + 1);
          }

          friendLogs = rows.map((r) => ({
            ...r,
            episodeCount: countMap.get(r.userId) ?? 0,
          }));
        }
      }
    }

    return NextResponse.json({
      media,
      userLog,
      watchedEpisodes,
      friendLogs,
    });
  } catch (err) {
    console.error("Media detail error:", err);
    return NextResponse.json({ error: "Could not load title details." }, { status: 500 });
  }
}
