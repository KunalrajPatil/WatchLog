import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL ?? "file:./local.db";
const authToken = process.env.DATABASE_AUTH_TOKEN || undefined;

const globalForDb = globalThis as unknown as {
  watchlogClient?: ReturnType<typeof createClient>;
  watchlogInitPromise?: Promise<void>;
};

export const client =
  globalForDb.watchlogClient ??
  createClient({
    url: databaseUrl,
    authToken,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.watchlogClient = client;
}

export const db = drizzle(client, { schema });

const SCHEMA_STATEMENTS = [
  `PRAGMA foreign_keys = ON`,
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    avatar_color TEXT NOT NULL DEFAULT '#E5A93C',
    bio TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions(user_id)`,
  `CREATE TABLE IF NOT EXISTS media_items (
    id TEXT PRIMARY KEY NOT NULL,
    tmdb_id INTEGER,
    media_type TEXT NOT NULL CHECK(media_type IN ('movie', 'tv')),
    title TEXT NOT NULL,
    original_title TEXT NOT NULL DEFAULT '',
    tagline TEXT NOT NULL DEFAULT '',
    overview TEXT NOT NULL DEFAULT '',
    release_year INTEGER,
    runtime_minutes INTEGER,
    genres TEXT NOT NULL DEFAULT '[]',
    director_or_creator TEXT NOT NULL DEFAULT '',
    poster_url TEXT,
    backdrop_url TEXT,
    accent_color TEXT NOT NULL DEFAULT '#2B1F16',
    total_seasons INTEGER,
    total_episodes INTEGER,
    external_rating REAL,
    seasons_json TEXT NOT NULL DEFAULT '[]',
    source TEXT NOT NULL DEFAULT 'cinemeta' CHECK(source IN ('tmdb', 'cinemeta', 'omdb', 'seed', 'custom')),
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS media_items_title_idx ON media_items(title)`,
  `CREATE INDEX IF NOT EXISTS media_items_type_idx ON media_items(media_type)`,
  `CREATE TABLE IF NOT EXISTS watch_logs (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    media_id TEXT NOT NULL REFERENCES media_items(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'watched' CHECK(status IN ('watched', 'watching', 'watchlist', 'dropped')),
    rating REAL,
    review TEXT,
    is_spoiler INTEGER NOT NULL DEFAULT 0,
    is_favorite INTEGER NOT NULL DEFAULT 0,
    rewatch_count INTEGER NOT NULL DEFAULT 0,
    watched_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS watch_logs_user_media_uniq ON watch_logs(user_id, media_id)`,
  `CREATE INDEX IF NOT EXISTS watch_logs_user_watched_idx ON watch_logs(user_id, watched_at)`,
  `CREATE INDEX IF NOT EXISTS watch_logs_media_idx ON watch_logs(media_id)`,
  `CREATE TABLE IF NOT EXISTS episode_logs (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    media_id TEXT NOT NULL REFERENCES media_items(id) ON DELETE CASCADE,
    season_number INTEGER NOT NULL,
    episode_number INTEGER NOT NULL,
    episode_title TEXT,
    runtime_minutes INTEGER,
    rating REAL,
    watched_at TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS episode_logs_user_media_ep_uniq ON episode_logs(user_id, media_id, season_number, episode_number)`,
  `CREATE INDEX IF NOT EXISTS episode_logs_user_media_idx ON episode_logs(user_id, media_id)`,
  `CREATE INDEX IF NOT EXISTS episode_logs_user_watched_idx ON episode_logs(user_id, watched_at)`,
  `CREATE TABLE IF NOT EXISTS groups (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    invite_code TEXT NOT NULL UNIQUE,
    theme_color TEXT NOT NULL DEFAULT '#E5A93C',
    created_by_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS group_members (
    id TEXT PRIMARY KEY NOT NULL,
    group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'member' CHECK(role IN ('owner', 'member')),
    joined_at TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS group_members_group_user_uniq ON group_members(group_id, user_id)`,
  `CREATE INDEX IF NOT EXISTS group_members_user_idx ON group_members(user_id)`,
  `CREATE TABLE IF NOT EXISTS ai_wrapped_snapshots (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    group_id TEXT REFERENCES groups(id) ON DELETE CASCADE,
    year INTEGER NOT NULL,
    stats_json TEXT NOT NULL,
    ai_narrative_json TEXT,
    provider TEXT NOT NULL DEFAULT 'rules-preview',
    generated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS ai_wrapped_user_year_idx ON ai_wrapped_snapshots(user_id, year)`,
  `CREATE INDEX IF NOT EXISTS ai_wrapped_group_year_idx ON ai_wrapped_snapshots(group_id, year)`,
];

async function migrateMediaItemsSourceCheck() {
  const res = await client.execute(
    `SELECT sql FROM sqlite_master WHERE type='table' AND name='media_items'`
  );
  const ddl = String(res.rows[0]?.sql ?? "");
  if (!ddl || ddl.includes("'cinemeta'")) return;
  if (!ddl.includes("CHECK(source IN ('tmdb', 'seed', 'custom'))")) return;

  if (databaseUrl.startsWith("file:")) {
    await client.execute(`PRAGMA foreign_keys = OFF`);
  }
  try {
    await client.execute(`CREATE TABLE media_items_new (
      id TEXT PRIMARY KEY NOT NULL,
      tmdb_id INTEGER,
      media_type TEXT NOT NULL CHECK(media_type IN ('movie', 'tv')),
      title TEXT NOT NULL,
      original_title TEXT NOT NULL DEFAULT '',
      tagline TEXT NOT NULL DEFAULT '',
      overview TEXT NOT NULL DEFAULT '',
      release_year INTEGER,
      runtime_minutes INTEGER,
      genres TEXT NOT NULL DEFAULT '[]',
      director_or_creator TEXT NOT NULL DEFAULT '',
      poster_url TEXT,
      backdrop_url TEXT,
      accent_color TEXT NOT NULL DEFAULT '#2B1F16',
      total_seasons INTEGER,
      total_episodes INTEGER,
      external_rating REAL,
      seasons_json TEXT NOT NULL DEFAULT '[]',
      source TEXT NOT NULL DEFAULT 'cinemeta' CHECK(source IN ('tmdb', 'cinemeta', 'omdb', 'seed', 'custom')),
      updated_at TEXT NOT NULL
    )`);
    await client.execute(`INSERT INTO media_items_new SELECT * FROM media_items`);
    await client.execute(`DROP TABLE media_items`);
    await client.execute(`ALTER TABLE media_items_new RENAME TO media_items`);
    await client.execute(
      `CREATE INDEX IF NOT EXISTS media_items_title_idx ON media_items(title)`
    );
    await client.execute(
      `CREATE INDEX IF NOT EXISTS media_items_type_idx ON media_items(media_type)`
    );
  } finally {
    if (databaseUrl.startsWith("file:")) {
      await client.execute(`PRAGMA foreign_keys = ON`);
    }
  }
}

async function initSchema() {
  for (const statement of SCHEMA_STATEMENTS) {
    if (statement.startsWith("PRAGMA") && !databaseUrl.startsWith("file:")) {
      continue;
    }
    await client.execute(statement);
  }
  await migrateMediaItemsSourceCheck();
}

export async function ensureDatabaseReady(): Promise<void> {
  if (!globalForDb.watchlogInitPromise) {
    globalForDb.watchlogInitPromise = initSchema().catch((err) => {
      globalForDb.watchlogInitPromise = undefined;
      throw err;
    });
  }
  await globalForDb.watchlogInitPromise;
}
