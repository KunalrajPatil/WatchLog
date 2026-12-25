import { NextResponse } from "next/server";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, ensureDatabaseReady } from "@/db";
import { episodeLogs, groupMembers, groups, mediaItems, users, watchLogs } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { parseGenres } from "@/lib/utils";

export async function GET(
  _request: Request,
  context: { params: Promise<{ groupId: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    await ensureDatabaseReady();
    const { groupId } = await context.params;

    const [membership] = await db
      .select()
      .from(groupMembers)
      .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, user.id)))
      .limit(1);

    if (!membership) {
      return NextResponse.json({ error: "Group not found or access denied." }, { status: 404 });
    }

    const [group] = await db.select().from(groups).where(eq(groups.id, groupId)).limit(1);
    if (!group) {
      return NextResponse.json({ error: "Group not found." }, { status: 404 });
    }

    const members = await db
      .select({
        id: users.id,
        name: users.name,
        username: users.username,
        avatarColor: users.avatarColor,
        bio: users.bio,
        role: groupMembers.role,
        joinedAt: groupMembers.joinedAt,
      })
      .from(groupMembers)
      .innerJoin(users, eq(groupMembers.userId, users.id))
      .where(eq(groupMembers.groupId, groupId));

    const memberIds = members.map((m) => m.id);
    const rows =
      memberIds.length > 0
        ? await db
            .select({
              log: watchLogs,
              media: mediaItems,
              author: {
                id: users.id,
                name: users.name,
                username: users.username,
                avatarColor: users.avatarColor,
              },
            })
            .from(watchLogs)
            .innerJoin(mediaItems, eq(watchLogs.mediaId, mediaItems.id))
            .innerJoin(users, eq(watchLogs.userId, users.id))
            .where(inArray(watchLogs.userId, memberIds))
            .orderBy(desc(watchLogs.watchedAt), desc(watchLogs.updatedAt))
        : [];

    const eps =
      memberIds.length > 0
        ? await db
            .select({
              userId: episodeLogs.userId,
              mediaId: episodeLogs.mediaId,
              runtimeMinutes: episodeLogs.runtimeMinutes,
            })
            .from(episodeLogs)
            .where(inArray(episodeLogs.userId, memberIds))
        : [];

    const epCountByUserMedia = new Map<string, number>();
    const epCountByUser = new Map<string, number>();
    for (const ep of eps) {
      const k = `${ep.userId}:${ep.mediaId}`;
      epCountByUserMedia.set(k, (epCountByUserMedia.get(k) ?? 0) + 1);
      epCountByUser.set(ep.userId, (epCountByUser.get(ep.userId) ?? 0) + 1);
    }

    const memberStats = members.map((m) => {
      const mLogs = rows.filter(
        (r) => r.author.id === m.id && (r.log.status === "watched" || r.log.status === "watching")
      );
      const moviesCount = mLogs.filter((r) => r.media.mediaType === "movie" && r.log.status === "watched").length;
      const rated = mLogs.map((r) => r.log.rating).filter((n): n is number => n !== null);
      const avgRating =
        rated.length > 0 ? Math.round((rated.reduce((a, b) => a + b, 0) / rated.length) * 10) / 10 : null;
      return {
        ...m,
        moviesWatched: moviesCount,
        episodesWatched: epCountByUser.get(m.id) ?? 0,
        avgRating,
      };
    });

    const feed = rows.map(({ log, media, author }) => ({
      ...log,
      author,
      episodeCount: epCountByUserMedia.get(`${author.id}:${media.id}`) ?? 0,
      media: {
        ...media,
        genres: parseGenres(media.genres),
      },
    }));

    return NextResponse.json({
      group: {
        ...group,
        myRole: membership.role,
      },
      members: memberStats,
      feed,
      stats: {
        totalMovies: feed.filter((f) => f.media.mediaType === "movie" && f.status === "watched").length,
        totalSeriesEntries: feed.filter((f) => f.media.mediaType === "tv" && (f.status === "watched" || f.status === "watching")).length,
        totalEpisodes: eps.length,
        uniqueTitles: new Set(feed.map((f) => f.media.id)).size,
      },
    });
  } catch (err) {
    console.error("Group detail error:", err);
    return NextResponse.json({ error: "Could not load group." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ groupId: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    await ensureDatabaseReady();
    const { groupId } = await context.params;

    const [membership] = await db
      .select()
      .from(groupMembers)
      .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, user.id)))
      .limit(1);

    if (!membership) {
      return NextResponse.json({ error: "Not a member of this group." }, { status: 404 });
    }

    if (membership.role === "owner") {
      await db.delete(groups).where(eq(groups.id, groupId));
    } else {
      await db
        .delete(groupMembers)
        .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, user.id)));
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Group delete/leave error:", err);
    return NextResponse.json({ error: "Could not update group membership." }, { status: 500 });
  }
}
