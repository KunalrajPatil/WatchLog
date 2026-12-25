import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9_]{3,24}$/,
      "Username must be 3–24 lowercase letters, numbers, or underscores"
    ),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters").max(128),
  bio: z.string().trim().max(180).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required").max(128),
});

export const mediaSnapshotSchema = z.object({
  id: z.string().trim().min(1).max(120),
  tmdbId: z.number().int().positive().nullable().optional(),
  mediaType: z.enum(["movie", "tv"]),
  title: z.string().trim().min(1).max(240),
  originalTitle: z.string().trim().max(240).optional(),
  tagline: z.string().trim().max(300).optional(),
  overview: z.string().trim().max(3000).optional(),
  releaseYear: z.number().int().min(1888).max(2100).nullable().optional(),
  runtimeMinutes: z.number().int().min(1).max(2000).nullable().optional(),
  genres: z.array(z.string().trim().max(40)).max(12).optional(),
  directorOrCreator: z.string().trim().max(200).optional(),
  posterUrl: z.string().trim().url().nullable().optional(),
  backdropUrl: z.string().trim().url().nullable().optional(),
  accentColor: z.string().trim().max(20).optional(),
  totalSeasons: z.number().int().min(0).max(200).nullable().optional(),
  totalEpisodes: z.number().int().min(0).max(5000).nullable().optional(),
  externalRating: z.number().min(0).max(10).nullable().optional(),
  source: z.enum(["tmdb", "cinemeta", "omdb", "seed", "custom"]).optional(),
});

export const upsertLogSchema = z.object({
  mediaId: z.string().trim().min(1).max(120),
  media: mediaSnapshotSchema.optional(),
  status: z.enum(["watched", "watching", "watchlist", "dropped"]).default("watched"),
  rating: z
    .number()
    .min(0.5, "Rating must be between 0.5 and 10")
    .max(10, "Rating must be between 0.5 and 10")
    .multipleOf(0.5)
    .nullable()
    .optional(),
  review: z.string().trim().max(4000).nullable().optional(),
  isSpoiler: z.boolean().optional(),
  isFavorite: z.boolean().optional(),
  rewatchCount: z.number().int().min(0).max(50).optional(),
  watchedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
    .optional(),
});

export const toggleEpisodeSchema = z.object({
  mediaId: z.string().trim().min(1).max(120),
  media: mediaSnapshotSchema.optional(),
  seasonNumber: z.number().int().min(0).max(200),
  episodeNumber: z.number().int().min(1).max(5000),
  episodeTitle: z.string().trim().max(240).nullable().optional(),
  runtimeMinutes: z.number().int().min(1).max(600).nullable().optional(),
  rating: z.number().min(0.5).max(10).multipleOf(0.5).nullable().optional(),
  watched: z.boolean(),
});

export const bulkSeasonSchema = z.object({
  mediaId: z.string().trim().min(1).max(120),
  media: mediaSnapshotSchema.optional(),
  seasonNumber: z.number().int().min(0).max(200),
  watched: z.boolean(),
  episodes: z
    .array(
      z.object({
        episodeNumber: z.number().int().min(1).max(5000),
        episodeTitle: z.string().trim().max(240).nullable().optional(),
        runtimeMinutes: z.number().int().min(1).max(600).nullable().optional(),
      })
    )
    .min(1)
    .max(200),
});

export const createGroupSchema = z.object({
  name: z.string().trim().min(2, "Group name must be at least 2 characters").max(60),
  description: z.string().trim().max(240).optional(),
  themeColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .optional(),
});

export const joinGroupSchema = z.object({
  inviteCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(4, "Enter a valid invite code")
    .max(16),
});

export const customMediaSchema = z.object({
  mediaType: z.enum(["movie", "tv"]),
  title: z.string().trim().min(1, "Title is required").max(200),
  releaseYear: z.number().int().min(1888).max(2100).nullable().optional(),
  runtimeMinutes: z.number().int().min(1).max(2000).nullable().optional(),
  directorOrCreator: z.string().trim().max(160).optional(),
  genres: z.array(z.string().trim().max(40)).max(6).optional(),
  overview: z.string().trim().max(2000).optional(),
  totalSeasons: z.number().int().min(1).max(100).nullable().optional(),
  totalEpisodes: z.number().int().min(1).max(3000).nullable().optional(),
});

export const generateWrappedSchema = z.object({
  year: z.number().int().min(2000).max(2100),
  scope: z.enum(["personal", "group"]).default("personal"),
  groupId: z.string().trim().min(1).optional(),
});
