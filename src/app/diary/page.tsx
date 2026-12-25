import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, ensureDatabaseReady } from "@/db";
import { episodeLogs, mediaItems, watchLogs } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { DiaryClient, type DiaryEntry } from "@/components/DiaryClient";
import { parseGenres } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DiaryPage() {
  await ensureDatabaseReady();
  const user = await getSessionUser();

  if (!user) {
    return (
      <AppShell user={null}>
        <div className="mx-auto max-w-lg rounded-3xl border border-white/10 bg-[#131318] p-10 text-center space-y-4">
          <h1 className="font-serif text-4xl text-[#F3F1EA]">Your Cinema Diary</h1>
          <p className="text-sm text-[#9A968C]">
            Sign in to view your logged films, episode progress, ratings, and reviews.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/login"
              className="rounded-full bg-[#E5A93C] px-5 py-2.5 text-sm font-semibold text-[#0A0A0D]"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="rounded-full border border-white/15 px-5 py-2.5 text-sm text-[#F3F1EA]"
            >
              Create Account
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const rows = await db
    .select({ log: watchLogs, media: mediaItems })
    .from(watchLogs)
    .innerJoin(mediaItems, eq(watchLogs.mediaId, mediaItems.id))
    .where(eq(watchLogs.userId, user.id))
    .orderBy(desc(watchLogs.watchedAt), desc(watchLogs.updatedAt));

  const eps = await db
    .select({
      mediaId: episodeLogs.mediaId,
      runtimeMinutes: episodeLogs.runtimeMinutes,
    })
    .from(episodeLogs)
    .where(eq(episodeLogs.userId, user.id));

  const epCountMap = new Map<string, number>();
  let epMinutes = 0;
  for (const ep of eps) {
    epCountMap.set(ep.mediaId, (epCountMap.get(ep.mediaId) ?? 0) + 1);
    epMinutes += ep.runtimeMinutes ?? 45;
  }

  const movieMinutes = rows
    .filter((r) => r.media.mediaType === "movie" && r.log.status === "watched")
    .reduce(
      (acc, r) => acc + (r.media.runtimeMinutes ?? 110) * (1 + r.log.rewatchCount),
      0
    );

  const entries: DiaryEntry[] = rows.map(({ log, media }) => ({
    id: log.id,
    mediaId: media.id,
    status: log.status,
    rating: log.rating,
    review: log.review,
    isSpoiler: log.isSpoiler,
    isFavorite: log.isFavorite,
    rewatchCount: log.rewatchCount,
    watchedAt: log.watchedAt,
    episodeCount: epCountMap.get(media.id) ?? 0,
    media: {
      id: media.id,
      title: media.title,
      mediaType: media.mediaType,
      releaseYear: media.releaseYear,
      runtimeMinutes: media.runtimeMinutes,
      directorOrCreator: media.directorOrCreator,
      posterUrl: media.posterUrl,
      accentColor: media.accentColor,
      totalEpisodes: media.totalEpisodes,
      genres: parseGenres(media.genres),
    },
  }));

  return (
    <AppShell user={user}>
      <DiaryClient
        entries={entries}
        totalEpisodes={eps.length}
        totalMinutes={movieMinutes + epMinutes}
      />
    </AppShell>
  );
}
