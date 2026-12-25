import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRuntime(minutes: number | null | undefined): string {
  if (!minutes || minutes <= 0) return "—";
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function formatHours(totalMinutes: number): string {
  const hrs = Math.round((totalMinutes / 60) * 10) / 10;
  return `${hrs.toLocaleString()}h`;
}

export function formatDateShort(isoDate: string | null | undefined): string {
  if (!isoDate) return "";
  const datePart = isoDate.slice(0, 10);
  const parsed = new Date(`${datePart}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

export function formatRating(rating: number | null | undefined): string {
  if (rating === null || rating === undefined || Number.isNaN(rating)) return "—";
  return Number.isInteger(rating) ? `${rating}.0` : rating.toFixed(1);
}

export function parseGenres(genresJson: string | null | undefined): string[] {
  if (!genresJson) return [];
  try {
    const parsed = JSON.parse(genresJson);
    return Array.isArray(parsed) ? parsed.filter((g) => typeof g === "string") : [];
  } catch {
    return [];
  }
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function mediaHref(mediaId: string): string {
  return `/media/${encodeURIComponent(mediaId)}`;
}

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function ratingLabel(rating: number | null | undefined): string {
  if (rating === null || rating === undefined) return "Unrated";
  if (rating >= 9.5) return "Masterpiece";
  if (rating >= 8.5) return "Essential";
  if (rating >= 7.5) return "Great";
  if (rating >= 6.5) return "Good";
  if (rating >= 5.0) return "Mixed";
  if (rating >= 3.0) return "Weak";
  return "Rough";
}

export const AVATAR_PALETTE = [
  "#E5A93C",
  "#C84B52",
  "#4E8C7D",
  "#6C7CE0",
  "#D97757",
  "#8F6CC4",
  "#4EA3C1",
];

export const GROUP_THEMES = [
  { name: "Marquee Gold", value: "#E5A93C" },
  { name: "Velvet Crimson", value: "#C84B52" },
  { name: "Technicolor Teal", value: "#4E8C7D" },
  { name: "Noir Cobalt", value: "#6C7CE0" },
  { name: "Sepia Copper", value: "#D97757" },
];
