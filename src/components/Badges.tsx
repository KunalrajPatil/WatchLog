import { Star } from "lucide-react";
import { cn, formatRating, getInitials } from "@/lib/utils";

export function RatingPill({
  rating,
  size = "sm",
  className,
}: {
  rating: number | null | undefined;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  if (rating === null || rating === undefined) return null;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border border-[#E5A93C]/30 bg-[#E5A93C]/12 font-mono font-medium text-[#F2C263]",
        size === "xs" && "px-1.5 py-0.5 text-[10px]",
        size === "sm" && "px-2 py-0.5 text-xs",
        size === "md" && "px-2.5 py-1 text-sm",
        size === "lg" && "px-3 py-1.5 text-base",
        className
      )}
    >
      <Star
        className={cn(
          "fill-[#E5A93C] text-[#E5A93C]",
          size === "xs" && "h-2.5 w-2.5",
          size === "sm" && "h-3 w-3",
          size === "md" && "h-3.5 w-3.5",
          size === "lg" && "h-4 w-4"
        )}
      />
      <span>{formatRating(rating)}</span>
      <span className="text-[#F3F1EA]/40">/10</span>
    </span>
  );
}

export function AvatarBadge({
  name,
  color = "#E5A93C",
  size = "sm",
  className,
}: {
  name: string;
  color?: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border border-white/15 font-mono font-semibold text-[#0A0A0D] shadow-sm",
        size === "xs" && "h-6 w-6 text-[10px]",
        size === "sm" && "h-8 w-8 text-[11px]",
        size === "md" && "h-10 w-10 text-xs",
        size === "lg" && "h-14 w-14 text-base",
        className
      )}
      style={{ backgroundColor: color }}
      title={name}
    >
      {getInitials(name)}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    watched: "bg-[#4E8C7D]/15 text-[#7AC4B2] border-[#4E8C7D]/30",
    watching: "bg-[#E5A93C]/15 text-[#F2C263] border-[#E5A93C]/30",
    watchlist: "bg-white/8 text-[#D8D4C9] border-white/15",
    dropped: "bg-[#C84B52]/15 text-[#E8858A] border-[#C84B52]/30",
  };
  const labels: Record<string, string> = {
    watched: "Watched",
    watching: "Watching",
    watchlist: "Watchlist",
    dropped: "Dropped",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide",
        styles[status] ?? styles.watchlist
      )}
    >
      {labels[status] ?? status}
    </span>
  );
}
