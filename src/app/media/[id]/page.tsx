import { notFound } from "next/navigation";
import { and, desc, eq, inArray, ne } from "drizzle-orm";
import { db, ensureDatabaseReady } from "@/db";
import { episodeLogs, groupMembers, users, watchLogs } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { resolveMediaDetail } from "@/lib/media-service";
import { AppShell } from "@/components/AppShell";
import { MediaDetailClient } from "@/components/MediaDetailClient";

export const dynamic = "force-dynamic";

export default async function MediaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await ensureDatabaseReady();
  const { id: rawId } = await params;
  const mediaId = decodeURIComponent(rawId);

  const media = await resolveMediaDetail(mediaId);
  if (!media) {
    notFound();
  }

  const user = await getSessionUser();
  let initialLog = null;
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

    if (existingLog) {
      initialLog = {
        status: existingLog.status,
        rating: existingLog.rating,
        review: existingLog.review,
        isSpoiler: existingLog.isSpoiler,
        isFavorite: existingLog.isFavorite,
        rewatchCount: existingLog.rewatchCount,
        watchedAt: existingLog.watchedAt,
      };
    }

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

    const myGroups = await db
      .select({ groupId: groupMembers.groupId })
      .from(groupMembers)
      .where(eq(groupMembers.userId, user.id));

    if (myGroups.length > 0) {
      const peerRows = await db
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
      const uniquePeers = Array.from(new Set(peerRows.map((p) => p.userId)));

      if (uniquePeers.length > 0) {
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
              inArray(watchLogs.userId, uniquePeers)
            )
          )
          .orderBy(desc(watchLogs.watchedAt));

        const epCounts = await db
          .select({ userId: episodeLogs.userId })
          .from(episodeLogs)
          .where(
            and(
              eq(episodeLogs.mediaId, mediaId),
              inArray(episodeLogs.userId, uniquePeers)
            )
          );
        const countMap = new Map<string, number>();
        for (const ep of epCounts) {
          countMap.set(ep.userId, (countMap.get(ep.userId) ?? 0) + 1);
        }

        friendLogs = rows.map((r) => ({
          ...r,
          episodeCount: countMap.get(r.userId) ?? 0,
        }));
      }
    }
  }

  return (
    <AppShell user={user}>
      <MediaDetailClient
        media={media}
        initialLog={initialLog}
        initialWatchedEpisodes={watchedEpisodes}
        friendLogs={friendLogs}
        isSignedIn={Boolean(user)}
      />
    </AppShell>
  );
}
