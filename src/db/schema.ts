import {
  sqliteTable,
  text,
  integer,
  real,
  uniqueIndex,
  index,
} from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  avatarColor: text("avatar_color").notNull().default("#E5A93C"),
  bio: text("bio").notNull().default(""),
  createdAt: text("created_at").notNull(),
});

export const sessions = sqliteTable(
  "sessions",
  {
    id: text("id").primaryKey(), // SHA-256 hex of session token
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: integer("expires_at").notNull(), // epoch ms
    createdAt: text("created_at").notNull(),
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)]
);

export const mediaItems = sqliteTable(
  "media_items",
  {
    id: text("id").primaryKey(), // e.g. "tmdb:movie:27205", "tmdb:tv:1396", "custom:<uuid>"
    tmdbId: integer("tmdb_id"),
    mediaType: text("media_type", { enum: ["movie", "tv"] }).notNull(),
    title: text("title").notNull(),
    originalTitle: text("original_title").notNull().default(""),
    tagline: text("tagline").notNull().default(""),
    overview: text("overview").notNull().default(""),
    releaseYear: integer("release_year"),
    runtimeMinutes: integer("runtime_minutes"), // movie length or avg episode length
    genres: text("genres").notNull().default("[]"), // JSON array of strings
    directorOrCreator: text("director_or_creator").notNull().default(""),
    posterUrl: text("poster_url"),
    backdropUrl: text("backdrop_url"),
    accentColor: text("accent_color").notNull().default("#2B1F16"),
    totalSeasons: integer("total_seasons"),
    totalEpisodes: integer("total_episodes"),
    externalRating: real("external_rating"),
    seasonsJson: text("seasons_json").notNull().default("[]"), // optional cached season summaries
    source: text("source", {
      enum: ["tmdb", "cinemeta", "omdb", "seed", "custom"],
    })
      .notNull()
      .default("cinemeta"),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("media_items_title_idx").on(table.title),
    index("media_items_type_idx").on(table.mediaType),
  ]
);

export const watchLogs = sqliteTable(
  "watch_logs",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    mediaId: text("media_id")
      .notNull()
      .references(() => mediaItems.id, { onDelete: "cascade" }),
    status: text("status", {
      enum: ["watched", "watching", "watchlist", "dropped"],
    })
      .notNull()
      .default("watched"),
    rating: real("rating"), // 0.5 to 10.0
    review: text("review"),
    isSpoiler: integer("is_spoiler", { mode: "boolean" }).notNull().default(false),
    isFavorite: integer("is_favorite", { mode: "boolean" }).notNull().default(false),
    rewatchCount: integer("rewatch_count").notNull().default(0),
    watchedAt: text("watched_at").notNull(), // YYYY-MM-DD
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("watch_logs_user_media_uniq").on(table.userId, table.mediaId),
    index("watch_logs_user_watched_idx").on(table.userId, table.watchedAt),
    index("watch_logs_media_idx").on(table.mediaId),
  ]
);

export const episodeLogs = sqliteTable(
  "episode_logs",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    mediaId: text("media_id")
      .notNull()
      .references(() => mediaItems.id, { onDelete: "cascade" }),
    seasonNumber: integer("season_number").notNull(),
    episodeNumber: integer("episode_number").notNull(),
    episodeTitle: text("episode_title"),
    runtimeMinutes: integer("runtime_minutes"),
    rating: real("rating"),
    watchedAt: text("watched_at").notNull(),
  },
  (table) => [
    uniqueIndex("episode_logs_user_media_ep_uniq").on(
      table.userId,
      table.mediaId,
      table.seasonNumber,
      table.episodeNumber
    ),
    index("episode_logs_user_media_idx").on(table.userId, table.mediaId),
    index("episode_logs_user_watched_idx").on(table.userId, table.watchedAt),
  ]
);

export const groups = sqliteTable("groups", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  inviteCode: text("invite_code").notNull().unique(),
  themeColor: text("theme_color").notNull().default("#E5A93C"),
  createdById: text("created_by_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: text("created_at").notNull(),
});

export const groupMembers = sqliteTable(
  "group_members",
  {
    id: text("id").primaryKey(),
    groupId: text("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["owner", "member"] }).notNull().default("member"),
    joinedAt: text("joined_at").notNull(),
  },
  (table) => [
    uniqueIndex("group_members_group_user_uniq").on(table.groupId, table.userId),
    index("group_members_user_idx").on(table.userId),
  ]
);

export const aiWrappedSnapshots = sqliteTable(
  "ai_wrapped_snapshots",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
    groupId: text("group_id").references(() => groups.id, { onDelete: "cascade" }),
    year: integer("year").notNull(),
    statsJson: text("stats_json").notNull(),
    aiNarrativeJson: text("ai_narrative_json"),
    provider: text("provider").notNull().default("rules-preview"),
    generatedAt: text("generated_at").notNull(),
  },
  (table) => [
    index("ai_wrapped_user_year_idx").on(table.userId, table.year),
    index("ai_wrapped_group_year_idx").on(table.groupId, table.year),
  ]
);

export type UserRow = typeof users.$inferSelect;
export type MediaItemRow = typeof mediaItems.$inferSelect;
export type WatchLogRow = typeof watchLogs.$inferSelect;
export type EpisodeLogRow = typeof episodeLogs.$inferSelect;
export type GroupRow = typeof groups.$inferSelect;
export type AiWrappedSnapshotRow = typeof aiWrappedSnapshots.$inferSelect;
