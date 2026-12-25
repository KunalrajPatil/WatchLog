import { notFound, redirect } from "next/navigation";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, ensureDatabaseReady } from "@/db";
import {
  episodeLogs,
  groupMembers,
  groups,
  mediaItems,
  users,
  watchLogs,
} from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { GroupDetailClient } from "@/components/GroupDetailClient";
import { parseGenres } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function GroupDetailPage({
  params,
}: {
  params: Promise<{ groupId: string }>;
}) {
  await ensureDatabaseReady();
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const { groupId } = await params;

  const [membership] = await db
    .select()
    .from(groupMembers)
    .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, user.id)))
    .limit(1);

  if (!membership) {
    notFound();
  }

  const [group] = await db.select().from(groups).where(eq(groups.id, groupId)).limit(1);
  if (!group) {
    notFound();
  }

  const membersRaw = await db
    .select({
      id: users.id,
      name: users.name,
      username: users.username,
      avatarColor: users.avatarColor,
      role: groupMembers.role,
    })
    .from(groupMembers)
    .innerJoin(users, eq(groupMembers.userId, users.id))
    .where(eq(groupMembers.groupId, groupId));

  const memberIds = membersRaw.map((m) => m.id);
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
          })
          .from(episodeLogs)
          .where(inArray(episodeLogs.userId, memberIds))
      : [];

  const epByUserMedia = new Map<string, number>();
  const epByUser = new Map<string, number>();
  for (const ep of eps) {
    const k = `${ep.userId}:${ep.mediaId}`;
    epByUserMedia.set(k, (epByUserMedia.get(k) ?? 0) + 1);
    epByUser.set(ep.userId, (epByUser.get(ep.userId) ?? 0) + 1);
  }

  const members = membersRaw.map((m) => {
    const mLogs = rows.filter(
      (r) =>
        r.author.id === m.id &&
        (r.log.status === "watched" || r.log.status === "watching")
    );
    const rated = mLogs
      .map((r) => r.log.rating)
      .filter((n): n is number => n !== null);
    return {
      ...m,
      moviesWatched: mLogs.filter(
        (r) => r.media.mediaType === "movie" && r.log.status === "watched"
      ).length,
      episodesWatched: epByUser.get(m.id) ?? 0,
      avgRating:
        rated.length > 0
          ? Math.round((rated.reduce((a, b) => a + b, 0) / rated.length) * 10) / 10
          : null,
    };
  });

  const feed = rows.map(({ log, media, author }) => ({
    id: log.id,
    mediaId: media.id,
    status: log.status,
    rating: log.rating,
    review: log.review,
    isSpoiler: log.isSpoiler,
    watchedAt: log.watchedAt,
    episodeCount: epByUserMedia.get(`${author.id}:${media.id}`) ?? 0,
    author,
    media: {
      id: media.id,
      title: media.title,
      mediaType: media.mediaType,
      releaseYear: media.releaseYear,
      directorOrCreator: media.directorOrCreator,
      posterUrl: media.posterUrl,
      accentColor: media.accentColor,
      totalEpisodes: media.totalEpisodes,
      genres: parseGenres(media.genres),
    },
  }));

  return (
    <AppShell user={user}>
      <GroupDetailClient
        group={{
          id: group.id,
          name: group.name,
          description: group.description,
          inviteCode: group.inviteCode,
          themeColor: group.themeColor,
          myRole: membership.role,
        }}
        members={members}
        feed={feed}
        stats={{
          totalMovies: feed.filter(
            (f) => f.media.mediaType === "movie" && f.status === "watched"
          ).length,
          totalSeriesEntries: feed.filter(
            (f) =>
              f.media.mediaType === "tv" &&
              (f.status === "watched" || f.status === "watching")
          ).length,
          totalEpisodes: eps.length,
          uniqueTitles: new Set(feed.map((f) => f.media.id)).size,
        }}
      />
    </AppShell>
  );
}
