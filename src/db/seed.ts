import { ensureDatabaseReady, db } from "./index";
import {
  users,
  mediaItems,
  watchLogs,
  episodeLogs,
  groups,
  groupMembers,
} from "./schema";
import { SEED_MEDIA } from "./seed-data";
import { hashPassword } from "../lib/auth";

async function seed() {
  await ensureDatabaseReady();
  const now = new Date().toISOString();

  // 1. Seed demo users (real scrypt-hashed passwords)
  const demoPasswordHash = hashPassword("cinema123");
  const seedUsers = [
    {
      id: "user_maya",
      name: "Maya Chen",
      username: "mayachen",
      email: "maya@watchlog.demo",
      passwordHash: demoPasswordHash,
      avatarColor: "#E5A93C",
      bio: "35mm devotee, sci-fi worldbuilding nerd, always rewatching Wong Kar-wai.",
      createdAt: "2026-01-03T10:00:00.000Z",
    },
    {
      id: "user_arjun",
      name: "Arjun Rao",
      username: "arjunrao",
      email: "arjun@watchlog.demo",
      passwordHash: demoPasswordHash,
      avatarColor: "#C84B52",
      bio: "Prestige TV completist and relentless director-filmography collector.",
      createdAt: "2026-01-05T11:30:00.000Z",
    },
    {
      id: "user_elena",
      name: "Elena Vance",
      username: "elenavance",
      email: "elena@watchlog.demo",
      passwordHash: demoPasswordHash,
      avatarColor: "#4E8C7D",
      bio: "Late-night thrillers, animated masterpieces, and strong espresso.",
      createdAt: "2026-01-07T09:15:00.000Z",
    },
  ];

  for (const u of seedUsers) {
    await db.insert(users).values(u).onConflictDoNothing();
  }

  // 2. Seed curated movies & TV series (real episode structures + verified posters)
  const { eq } = await import("drizzle-orm");
  for (const m of SEED_MEDIA) {
    const posterUrl = `https://images.metahub.space/poster/medium/${m.imdbId}/img`;
    const backdropUrl = `https://images.metahub.space/background/medium/${m.imdbId}/img`;
    await db
      .insert(mediaItems)
      .values({
        id: m.id,
        tmdbId: m.tmdbId,
        mediaType: m.mediaType,
        title: m.title,
        originalTitle: m.originalTitle,
        tagline: m.tagline,
        overview: m.overview,
        releaseYear: m.releaseYear,
        runtimeMinutes: m.runtimeMinutes,
        genres: JSON.stringify(m.genres),
        directorOrCreator: m.directorOrCreator,
        posterUrl,
        backdropUrl,
        accentColor: m.accentColor,
        totalSeasons: m.totalSeasons ?? null,
        totalEpisodes: m.totalEpisodes ?? null,
        externalRating: m.externalRating,
        seasonsJson: JSON.stringify(m.seasons ?? []),
        source: "seed",
        updatedAt: now,
      })
      .onConflictDoNothing();

    // Ensure existing seeded rows also receive verified poster/backdrop URLs
    await db
      .update(mediaItems)
      .set({ posterUrl, backdropUrl })
      .where(eq(mediaItems.id, m.id));
  }

  // 3. Seed friend group ("Midnight Screening Club")
  const clubId = "group_midnight_club";
  await db
    .insert(groups)
    .values({
      id: clubId,
      name: "Midnight Screening Club",
      description:
        "Friday night double features, heated 10-point ratings, and spoiler-tagged finale debates.",
      inviteCode: "REEL2026",
      themeColor: "#E5A93C",
      createdById: "user_maya",
      createdAt: "2026-01-10T20:00:00.000Z",
    })
    .onConflictDoNothing();

  const members = [
    { id: "gm_maya", groupId: clubId, userId: "user_maya", role: "owner" as const, joinedAt: "2026-01-10T20:00:00.000Z" },
    { id: "gm_arjun", groupId: clubId, userId: "user_arjun", role: "member" as const, joinedAt: "2026-01-11T14:20:00.000Z" },
    { id: "gm_elena", groupId: clubId, userId: "user_elena", role: "member" as const, joinedAt: "2026-01-12T18:45:00.000Z" },
  ];

  for (const gm of members) {
    await db.insert(groupMembers).values(gm).onConflictDoNothing();
  }

  // 4. Seed watch logs across 2026 so diary, group feed & Wrapped stats come alive
  const logs = [
    // Maya
    {
      id: "log_maya_dune2",
      userId: "user_maya",
      mediaId: "tmdb:movie:693134",
      status: "watched" as const,
      rating: 9.5,
      review:
        "Monumental scale that never forgets the weight of a single silence. The black-and-white Giedi Prime sequence feels carved straight out of marble.",
      isSpoiler: false,
      isFavorite: true,
      rewatchCount: 1,
      watchedAt: "2026-02-14",
    },
    {
      id: "log_maya_itmfl",
      userId: "user_maya",
      mediaId: "tmdb:movie:843",
      status: "watched" as const,
      rating: 10,
      review:
        "Every staircase, noodle run, and lingering glance carries an entire lifetime. Still the gold standard of longing on film.",
      isSpoiler: false,
      isFavorite: true,
      rewatchCount: 2,
      watchedAt: "2026-04-08",
    },
    {
      id: "log_maya_severance",
      userId: "user_maya",
      mediaId: "tmdb:tv:95396",
      status: "watching" as const,
      rating: 9.0,
      review:
        "Taut corporate surrealism with production design so crisp you can practically hear the fluorescent hum.",
      isSpoiler: false,
      isFavorite: true,
      rewatchCount: 0,
      watchedAt: "2026-11-18",
    },
    {
      id: "log_maya_pastlives",
      userId: "user_maya",
      mediaId: "tmdb:movie:762509",
      status: "watched" as const,
      rating: 9.0,
      review:
        "Quietly devastating. That final walk down the East Village block stayed with me for an entire week.",
      isSpoiler: false,
      isFavorite: false,
      rewatchCount: 0,
      watchedAt: "2026-06-22",
    },
    {
      id: "log_maya_br2049",
      userId: "user_maya",
      mediaId: "tmdb:movie:335984",
      status: "watched" as const,
      rating: 9.5,
      review:
        "Roger Deakins turned rain, haze, and sodium vapor into pure poetry. A rare sequel that expands the soul of the original.",
      isSpoiler: false,
      isFavorite: true,
      rewatchCount: 1,
      watchedAt: "2026-09-12",
    },
    {
      id: "log_maya_whiplash",
      userId: "user_maya",
      mediaId: "tmdb:movie:244786",
      status: "watchlist" as const,
      rating: null,
      review: null,
      isSpoiler: false,
      isFavorite: false,
      rewatchCount: 0,
      watchedAt: "2026-12-01",
    },
    // Arjun
    {
      id: "log_arjun_parasite",
      userId: "user_arjun",
      mediaId: "tmdb:movie:496243",
      status: "watched" as const,
      rating: 9.5,
      review:
        "Razor-sharp tonal choreography. Shifts from heist farce to Gothic horror without dropping a single frame.",
      isSpoiler: false,
      isFavorite: true,
      rewatchCount: 1,
      watchedAt: "2026-03-04",
    },
    {
      id: "log_arjun_shogun",
      userId: "user_arjun",
      mediaId: "tmdb:tv:126308",
      status: "watched" as const,
      rating: 9.5,
      review:
        "Every conversation plays like a chess match with steel under the table. Crimson Sky deserves every trophy ever minted.",
      isSpoiler: false,
      isFavorite: true,
      rewatchCount: 0,
      watchedAt: "2026-07-19",
    },
    {
      id: "log_arjun_thebear",
      userId: "user_arjun",
      mediaId: "tmdb:tv:136315",
      status: "watched" as const,
      rating: 9.0,
      review:
        "Forks might be the single most uplifting 34 minutes of television this decade. Yes, chef.",
      isSpoiler: false,
      isFavorite: false,
      rewatchCount: 0,
      watchedAt: "2026-10-03",
    },
    {
      id: "log_arjun_interstellar",
      userId: "user_arjun",
      mediaId: "tmdb:movie:157336",
      status: "watched" as const,
      rating: 8.5,
      review:
        "Big, earnest, organ-blasting sci-fi. The docking sequence still makes me hold my breath on the fourth viewing.",
      isSpoiler: false,
      isFavorite: false,
      rewatchCount: 2,
      watchedAt: "2026-05-15",
    },
    {
      id: "log_arjun_whiplash",
      userId: "user_arjun",
      mediaId: "tmdb:movie:244786",
      status: "watched" as const,
      rating: 9.0,
      review:
        "Edited like a thriller, scored like a street fight. That final drum solo cuts deeper than any horror film.",
      isSpoiler: false,
      isFavorite: true,
      rewatchCount: 0,
      watchedAt: "2026-12-08",
    },
    // Elena
    {
      id: "log_elena_spirited",
      userId: "user_elena",
      mediaId: "tmdb:movie:129",
      status: "watched" as const,
      rating: 10,
      review:
        "The train across the flooded sea is pure cinema magic. Zero wasted brushstrokes, infinite wonder.",
      isSpoiler: false,
      isFavorite: true,
      rewatchCount: 2,
      watchedAt: "2026-01-29",
    },
    {
      id: "log_elena_chernobyl",
      userId: "user_elena",
      mediaId: "tmdb:tv:87108",
      status: "watched" as const,
      rating: 9.5,
      review:
        "Relentless, solemn, and meticulously crafted. The Geiger counter ticking acts as a better villain than any monster.",
      isSpoiler: false,
      isFavorite: true,
      rewatchCount: 0,
      watchedAt: "2026-08-11",
    },
    {
      id: "log_elena_arcane",
      userId: "user_elena",
      mediaId: "tmdb:tv:94605",
      status: "watched" as const,
      rating: 9.0,
      review:
        "Every paused frame looks like an oil painting in a gallery. Episode 3 wrecked the entire group chat.",
      isSpoiler: false,
      isFavorite: false,
      rewatchCount: 0,
      watchedAt: "2026-10-27",
    },
    {
      id: "log_elena_budapest",
      userId: "user_elena",
      mediaId: "tmdb:movie:120467",
      status: "watched" as const,
      rating: 8.5,
      review:
        "Pastel diorama perfection with a surprisingly bittersweet pulse underneath the whimsy.",
      isSpoiler: false,
      isFavorite: false,
      rewatchCount: 1,
      watchedAt: "2026-04-21",
    },
    {
      id: "log_elena_dune2",
      userId: "user_elena",
      mediaId: "tmdb:movie:693134",
      status: "watched" as const,
      rating: 9.0,
      review:
        "Saw it in the loudest room in town and my chest was vibrating from the opening thumper.",
      isSpoiler: false,
      isFavorite: false,
      rewatchCount: 0,
      watchedAt: "2026-12-14",
    },
    {
      id: "log_elena_eternal",
      userId: "user_elena",
      mediaId: "tmdb:movie:38",
      status: "watched" as const,
      rating: 9.5,
      review:
        "Still breaks me every winter. Hand-crafted camera tricks make the crumbling memories ache so much more.",
      isSpoiler: false,
      isFavorite: true,
      rewatchCount: 1,
      watchedAt: "2026-12-20",
    },
  ];

  for (const log of logs) {
    const ts = `${log.watchedAt}T21:00:00.000Z`;
    await db
      .insert(watchLogs)
      .values({
        ...log,
        createdAt: ts,
        updatedAt: ts,
      })
      .onConflictDoNothing();
  }

  // 5. Seed episode logs for TV shows so episode progress bars & Wrapped hours look realistic
  const severance = SEED_MEDIA.find((m) => m.id === "tmdb:tv:95396")!;
  for (const ep of severance.seasons![0].episodes) {
    await db
      .insert(episodeLogs)
      .values({
        id: `ep_maya_sev_s1e${ep.episodeNumber}`,
        userId: "user_maya",
        mediaId: severance.id,
        seasonNumber: 1,
        episodeNumber: ep.episodeNumber,
        episodeTitle: ep.title,
        runtimeMinutes: ep.runtimeMinutes,
        rating: ep.episodeNumber === 9 ? 10 : 9,
        watchedAt: `2026-09-${String(10 + ep.episodeNumber).padStart(2, "0")}T22:00:00.000Z`,
      })
      .onConflictDoNothing();
  }
  for (const ep of severance.seasons![1].episodes.slice(0, 4)) {
    await db
      .insert(episodeLogs)
      .values({
        id: `ep_maya_sev_s2e${ep.episodeNumber}`,
        userId: "user_maya",
        mediaId: severance.id,
        seasonNumber: 2,
        episodeNumber: ep.episodeNumber,
        episodeTitle: ep.title,
        runtimeMinutes: ep.runtimeMinutes,
        rating: ep.episodeNumber === 4 ? 9.5 : 8.5,
        watchedAt: `2026-11-${String(12 + ep.episodeNumber).padStart(2, "0")}T22:00:00.000Z`,
      })
      .onConflictDoNothing();
  }

  const shogun = SEED_MEDIA.find((m) => m.id === "tmdb:tv:126308")!;
  for (const ep of shogun.seasons![0].episodes) {
    await db
      .insert(episodeLogs)
      .values({
        id: `ep_arjun_sho_s1e${ep.episodeNumber}`,
        userId: "user_arjun",
        mediaId: shogun.id,
        seasonNumber: 1,
        episodeNumber: ep.episodeNumber,
        episodeTitle: ep.title,
        runtimeMinutes: ep.runtimeMinutes,
        rating: ep.episodeNumber >= 9 ? 10 : 9,
        watchedAt: `2026-07-${String(5 + ep.episodeNumber).padStart(2, "0")}T21:30:00.000Z`,
      })
      .onConflictDoNothing();
  }

  const theBear = SEED_MEDIA.find((m) => m.id === "tmdb:tv:136315")!;
  for (const season of theBear.seasons!) {
    for (const ep of season.episodes) {
      await db
        .insert(episodeLogs)
        .values({
          id: `ep_arjun_bear_s${season.seasonNumber}e${ep.episodeNumber}`,
          userId: "user_arjun",
          mediaId: theBear.id,
          seasonNumber: season.seasonNumber,
          episodeNumber: ep.episodeNumber,
          episodeTitle: ep.title,
          runtimeMinutes: ep.runtimeMinutes,
          rating: ep.title === "Forks" ? 10 : 8.5,
          watchedAt: `2026-10-${String(Math.min(28, ep.episodeNumber)).padStart(2, "0")}T20:00:00.000Z`,
        })
        .onConflictDoNothing();
    }
  }

  const chernobyl = SEED_MEDIA.find((m) => m.id === "tmdb:tv:87108")!;
  for (const ep of chernobyl.seasons![0].episodes) {
    await db
      .insert(episodeLogs)
      .values({
        id: `ep_elena_cher_s1e${ep.episodeNumber}`,
        userId: "user_elena",
        mediaId: chernobyl.id,
        seasonNumber: 1,
        episodeNumber: ep.episodeNumber,
        episodeTitle: ep.title,
        runtimeMinutes: ep.runtimeMinutes,
        rating: 9.5,
        watchedAt: `2026-08-${String(4 + ep.episodeNumber).padStart(2, "0")}T23:00:00.000Z`,
      })
      .onConflictDoNothing();
  }

  const arcane = SEED_MEDIA.find((m) => m.id === "tmdb:tv:94605")!;
  for (const ep of arcane.seasons![0].episodes) {
    await db
      .insert(episodeLogs)
      .values({
        id: `ep_elena_arc_s1e${ep.episodeNumber}`,
        userId: "user_elena",
        mediaId: arcane.id,
        seasonNumber: 1,
        episodeNumber: ep.episodeNumber,
        episodeTitle: ep.title,
        runtimeMinutes: ep.runtimeMinutes,
        rating: ep.episodeNumber === 3 || ep.episodeNumber === 9 ? 9.5 : 8.5,
        watchedAt: `2026-10-${String(14 + ep.episodeNumber).padStart(2, "0")}T21:15:00.000Z`,
      })
      .onConflictDoNothing();
  }

  console.log("WatchLog database seeded successfully.");
  console.log("Demo accounts (password: cinema123):");
  console.log("  - maya@watchlog.demo (@mayachen)");
  console.log("  - arjun@watchlog.demo (@arjunrao)");
  console.log("  - elena@watchlog.demo (@elenavance)");
  console.log("Demo friend group: Midnight Screening Club (invite code: REEL2026)");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
