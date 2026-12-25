import Link from "next/link";
import { desc, eq, inArray } from "drizzle-orm";
import {
  ArrowRight,
  Clock,
  Film,
  Search,
  Sparkles,
  Star,
  Tv,
  Users,
} from "lucide-react";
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
import { CinemaPoster } from "@/components/CinemaPoster";
import { AvatarBadge, RatingPill, StatusBadge } from "@/components/Badges";
import { SpoilerText } from "@/components/SpoilerText";
import { formatDateShort, formatHours, mediaHref } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await ensureDatabaseReady();
  const user = await getSessionUser();

  const catalog = await db
    .select()
    .from(mediaItems)
    .orderBy(desc(mediaItems.externalRating))
    .limit(10);

  let myStats = {
    movies: 0,
    episodes: 0,
    hours: 0,
    avgRating: null as number | null,
    groups: 0,
  };

  let friendFeed: {
    id: string;
    mediaId: string;
    title: string;
    mediaType: "movie" | "tv";
    releaseYear: number | null;
    posterUrl: string | null;
    accentColor: string;
    directorOrCreator: string;
    authorName: string;
    authorColor: string;
    status: string;
    rating: number | null;
    review: string | null;
    isSpoiler: boolean;
    watchedAt: string;
  }[] = [];

  if (user) {
    const myLogs = await db
      .select({ log: watchLogs, media: mediaItems })
      .from(watchLogs)
      .innerJoin(mediaItems, eq(watchLogs.mediaId, mediaItems.id))
      .where(eq(watchLogs.userId, user.id));

    const myEpisodes = await db
      .select({ runtimeMinutes: episodeLogs.runtimeMinutes })
      .from(episodeLogs)
      .where(eq(episodeLogs.userId, user.id));

    const myMemberships = await db
      .select({ groupId: groupMembers.groupId })
      .from(groupMembers)
      .where(eq(groupMembers.userId, user.id));

    const watchedMovies = myLogs.filter(
      (r) => r.media.mediaType === "movie" && r.log.status === "watched"
    );
    const ratedLogs = myLogs
      .map((r) => r.log.rating)
      .filter((r): r is number => r !== null);
    const movieMinutes = watchedMovies.reduce(
      (acc, r) => acc + (r.media.runtimeMinutes ?? 110) * (1 + r.log.rewatchCount),
      0
    );
    const epMinutes = myEpisodes.reduce(
      (acc, ep) => acc + (ep.runtimeMinutes ?? 45),
      0
    );

    myStats = {
      movies: watchedMovies.length,
      episodes: myEpisodes.length,
      hours: movieMinutes + epMinutes,
      avgRating:
        ratedLogs.length > 0
          ? Math.round((ratedLogs.reduce((a, b) => a + b, 0) / ratedLogs.length) * 10) / 10
          : null,
      groups: myMemberships.length,
    };

    if (myMemberships.length > 0) {
      const peerRows = await db
        .select({ userId: groupMembers.userId })
        .from(groupMembers)
        .where(
          inArray(
            groupMembers.groupId,
            myMemberships.map((m) => m.groupId)
          )
        );
      const uniqueIds = Array.from(new Set(peerRows.map((p) => p.userId)));

      if (uniqueIds.length > 0) {
        const rows = await db
          .select({
            log: watchLogs,
            media: mediaItems,
            author: users,
          })
          .from(watchLogs)
          .innerJoin(mediaItems, eq(watchLogs.mediaId, mediaItems.id))
          .innerJoin(users, eq(watchLogs.userId, users.id))
          .where(inArray(watchLogs.userId, uniqueIds))
          .orderBy(desc(watchLogs.watchedAt), desc(watchLogs.updatedAt))
          .limit(6);

        friendFeed = rows.map(({ log, media, author }) => ({
          id: log.id,
          mediaId: media.id,
          title: media.title,
          mediaType: media.mediaType,
          releaseYear: media.releaseYear,
          posterUrl: media.posterUrl,
          accentColor: media.accentColor,
          directorOrCreator: media.directorOrCreator,
          authorName: author.name,
          authorColor: author.avatarColor,
          status: log.status,
          rating: log.rating,
          review: log.review,
          isSpoiler: log.isSpoiler,
          watchedAt: log.watchedAt,
        }));
      }
    }
  } else {
    // Public landing showcase uses sample reviews from the seeded screening club
    const demoGroup = await db
      .select({ id: groups.id })
      .from(groups)
      .where(eq(groups.inviteCode, "REEL2026"))
      .limit(1);

    if (demoGroup.length > 0) {
      const memberRows = await db
        .select({ userId: groupMembers.userId })
        .from(groupMembers)
        .where(eq(groupMembers.groupId, demoGroup[0].id));
      const ids = memberRows.map((m) => m.userId);
      if (ids.length > 0) {
        const rows = await db
          .select({ log: watchLogs, media: mediaItems, author: users })
          .from(watchLogs)
          .innerJoin(mediaItems, eq(watchLogs.mediaId, mediaItems.id))
          .innerJoin(users, eq(watchLogs.userId, users.id))
          .where(inArray(watchLogs.userId, ids))
          .orderBy(desc(watchLogs.watchedAt))
          .limit(4);

        friendFeed = rows
          .filter((r) => Boolean(r.log.review))
          .map(({ log, media, author }) => ({
            id: log.id,
            mediaId: media.id,
            title: media.title,
            mediaType: media.mediaType,
            releaseYear: media.releaseYear,
            posterUrl: media.posterUrl,
            accentColor: media.accentColor,
            directorOrCreator: media.directorOrCreator,
            authorName: author.name,
            authorColor: author.avatarColor,
            status: log.status,
            rating: log.rating,
            review: log.review,
            isSpoiler: log.isSpoiler,
            watchedAt: log.watchedAt,
          }));
      }
    }
  }

  return (
    <AppShell user={user}>
      <div className="space-y-12 animate-fade-in-up">
        {/* Marquee Hero */}
        <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#111116] p-7 sm:p-10 lg:p-12 shadow-2xl">
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#E5A93C]/12 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-10 h-64 w-64 rounded-full bg-[#C84B52]/10 blur-3xl" />

          <div className="relative z-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E5A93C]/30 bg-[#E5A93C]/10 px-3 py-1 text-[11px] font-mono uppercase tracking-[0.2em] text-[#F2C263]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E5A93C]" />
                {user ? `Welcome back, ${user.name.split(" ")[0]}` : "Now Showing · Private Cinema Log"}
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl leading-[1.03] tracking-tight text-[#F3F1EA]">
                Track every frame.{" "}
                <span className="italic text-[#F2C263]">Argue every rating.</span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-[#A7A298]">
                A clean cinema diary for movies and episode-by-episode series tracking.
                Score out of 10, write spoiler-safe reviews, build private clubs with
                your friends, and generate your annual AI-ready Wrapped reel.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/search"
                  className="inline-flex items-center gap-2 rounded-full bg-[#E5A93C] px-5 py-2.5 text-sm font-semibold text-[#0A0A0D] transition hover:bg-[#F2C263]"
                >
                  <Search className="h-4 w-4" />
                  Search & Log a Title
                </Link>
                <Link
                  href={user ? "/groups" : "/register"}
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 py-2.5 text-sm font-medium text-[#F3F1EA] transition hover:border-[#E5A93C]/40 hover:bg-white/[0.08]"
                >
                  <Users className="h-4 w-4 text-[#E5A93C]" />
                  {user ? "Open Friend Clubs" : "Create Free Account"}
                </Link>
                <Link
                  href="/wrapped"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#F2C263] hover:underline"
                >
                  <Sparkles className="h-4 w-4" />
                  Preview 2026 Wrapped
                </Link>
              </div>
            </div>

            {/* Right marquee poster fan */}
            <div className="hidden lg:flex lg:col-span-5 items-center justify-center relative h-64">
              {catalog.slice(0, 3).map((item, idx) => (
                <Link
                  key={item.id}
                  href={mediaHref(item.id)}
                  className="group absolute w-40 transition-all duration-300 hover:z-30 hover:-translate-y-2"
                  style={{
                    transform:
                      idx === 0
                        ? "translateX(-82px) rotate(-9deg) scale(0.92)"
                        : idx === 1
                          ? "translateX(0px) rotate(0deg) scale(1.04)"
                          : "translateX(82px) rotate(9deg) scale(0.92)",
                    zIndex: idx === 1 ? 20 : 10,
                  }}
                >
                  <CinemaPoster
                    title={item.title}
                    mediaType={item.mediaType}
                    releaseYear={item.releaseYear}
                    directorOrCreator={item.directorOrCreator}
                    posterUrl={item.posterUrl}
                    accentColor={item.accentColor}
                    size="sm"
                  />
                </Link>
              ))}
            </div>
          </div>

          {user && (
            <div className="relative z-10 mt-8 grid grid-cols-2 gap-3 border-t border-white/[0.08] pt-6 sm:grid-cols-4">
              <StatTile icon={Film} label="Movies Logged" value={String(myStats.movies)} />
              <StatTile icon={Tv} label="Episodes Tracked" value={String(myStats.episodes)} />
              <StatTile icon={Clock} label="Screen Time" value={formatHours(myStats.hours)} />
              <StatTile
                icon={Star}
                label="Avg Rating"
                value={myStats.avgRating !== null ? `${myStats.avgRating}/10` : "—"}
              />
            </div>
          )}
        </section>

        {/* Curated Shelf */}
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#E5A93C]">
                Featured Archive
              </p>
              <h2 className="font-serif text-3xl text-[#F3F1EA]">
                Films & Series on the Marquee
              </h2>
            </div>
            <Link
              href="/search"
              className="inline-flex items-center gap-1 text-sm text-[#A7A298] hover:text-[#F2C263] transition"
            >
              Browse & Search <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {catalog.map((item) => (
              <Link
                key={item.id}
                href={mediaHref(item.id)}
                className="group space-y-2 focus:outline-none"
              >
                <CinemaPoster
                  title={item.title}
                  mediaType={item.mediaType}
                  releaseYear={item.releaseYear}
                  directorOrCreator={item.directorOrCreator}
                  posterUrl={item.posterUrl}
                  accentColor={item.accentColor}
                  showTypeBadge
                />
                <div className="space-y-0.5 px-0.5">
                  <p className="truncate text-sm font-medium text-[#F3F1EA] group-hover:text-[#F2C263] transition">
                    {item.title}
                  </p>
                  <p className="truncate text-xs text-[#8F8B82]">
                    {item.releaseYear ?? "—"} · {item.directorOrCreator || (item.mediaType === "tv" ? "Series" : "Film")}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Recent Screening Activity */}
        {friendFeed.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#C84B52]">
                  {user ? "From Your Friend Clubs" : "Live Sample · Midnight Screening Club"}
                </p>
                <h2 className="font-serif text-3xl text-[#F3F1EA]">
                  Recent Screening Notes
                </h2>
              </div>
              <Link
                href={user ? "/groups" : "/login"}
                className="inline-flex items-center gap-1 text-sm text-[#A7A298] hover:text-[#F2C263] transition"
              >
                {user ? "All Friend Clubs" : "Try demo club"} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {friendFeed.map((entry) => (
                <article
                  key={entry.id}
                  className="group flex gap-4 rounded-2xl border border-white/[0.08] bg-[#131318] p-4 transition hover:border-white/15"
                >
                  <Link href={mediaHref(entry.mediaId)} className="w-20 shrink-0">
                    <CinemaPoster
                      title={entry.title}
                      mediaType={entry.mediaType}
                      releaseYear={entry.releaseYear}
                      posterUrl={entry.posterUrl}
                      accentColor={entry.accentColor}
                      size="sm"
                    />
                  </Link>
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={mediaHref(entry.mediaId)}
                          className="block truncate font-serif text-xl text-[#F3F1EA] hover:text-[#F2C263]"
                        >
                          {entry.title}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#8F8B82]">
                          <AvatarBadge name={entry.authorName} color={entry.authorColor} size="xs" />
                          <span className="text-[#D8D4C9]">{entry.authorName}</span>
                          <span>·</span>
                          <span>{formatDateShort(entry.watchedAt)}</span>
                        </div>
                      </div>
                      <RatingPill rating={entry.rating} size="xs" />
                    </div>

                    {entry.review ? (
                      <div className="text-sm">
                        <SpoilerText text={entry.review} isSpoiler={entry.isSpoiler} />
                      </div>
                    ) : (
                      <StatusBadge status={entry.status} />
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Future AI Wrapped Teaser Card */}
        <section className="relative overflow-hidden rounded-3xl border border-[#E5A93C]/25 bg-gradient-to-br from-[#1C1610] via-[#131318] to-[#1A1216] p-7 sm:p-9">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.22em] text-[#F2C263]">
                <Sparkles className="h-3.5 w-3.5" />
                Spotify-Style Year in Cinema · LLM Slot Ready
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#F3F1EA]">
                Your Year in Cinema, Wrapped.
              </h2>
              <p className="text-sm leading-relaxed text-[#A7A298]">
                WatchLog already aggregates every film, TV episode, genre, director, and review
                across your year (and your friend groups) into a live interactive story deck —
                architected with a clean <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-xs text-[#F2C263]">wrapped-generator</code> hook
                ready for Gemini, OpenAI, or Anthropic storytelling.
              </p>
            </div>
            <Link
              href="/wrapped"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#F3F1EA] px-6 py-3 text-sm font-semibold text-[#0A0A0D] transition hover:bg-[#F2C263]"
            >
              Open Wrapped Deck
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </div>
    </AppShell>
  );
}

function StatTile({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-4 py-3">
      <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#8F8B82]">
        <Icon className="h-3.5 w-3.5 text-[#E5A93C]" />
        {label}
      </div>
      <p className="mt-1 font-serif text-2xl text-[#F3F1EA]">{value}</p>
    </div>
  );
}
