"use client";

import { useState } from "react";
import { Film, Tv } from "lucide-react";
import { cn } from "@/lib/utils";

interface CinemaPosterProps {
  title: string;
  mediaType: "movie" | "tv";
  releaseYear?: number | null;
  directorOrCreator?: string;
  posterUrl?: string | null;
  accentColor?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  showTypeBadge?: boolean;
}

export function CinemaPoster({
  title,
  mediaType,
  releaseYear,
  directorOrCreator,
  posterUrl,
  accentColor = "#2B1F16",
  className,
  size = "md",
  showTypeBadge = false,
}: CinemaPosterProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(posterUrl && !imgFailed);

  return (
    <div
      className={cn(
        "relative aspect-[2/3] w-full overflow-hidden rounded-lg border border-white/10 bg-[#17171E] shadow-lg select-none",
        className
      )}
    >
      {showImage ? (
        <img
          src={posterUrl!}
          alt={title}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
      ) : (
        <div
          className="relative flex h-full w-full flex-col justify-between p-3.5 transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          style={{
            background: `radial-gradient(120% 90% at 20% 10%, ${accentColor}EE 0%, #111116 68%, #09090C 100%)`,
          }}
        >
          {/* Subtle Criterion-style double frame */}
          <div className="pointer-events-none absolute inset-2 rounded-[3px] border border-white/12" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_80%,rgba(229,169,60,0.12),transparent_55%)]" />

          <div className="relative z-10 flex items-center justify-between text-[9px] font-mono uppercase tracking-[0.22em] text-[#F3F1EA]/65">
            <span>{mediaType === "movie" ? "FEATURE" : "SERIES"}</span>
            {releaseYear && <span>{releaseYear}</span>}
          </div>

          <div className="relative z-10 my-auto py-2 text-center">
            <p
              className={cn(
                "font-serif leading-[1.02] tracking-tight text-[#F3F1EA] drop-shadow-sm line-clamp-4",
                size === "sm" && "text-sm",
                size === "md" && "text-lg sm:text-xl",
                size === "lg" && "text-2xl sm:text-3xl"
              )}
            >
              {title}
            </p>
          </div>

          <div className="relative z-10 flex flex-col items-center gap-1 text-center">
            <div className="h-px w-8 bg-[#E5A93C]/55" />
            {directorOrCreator ? (
              <p className="w-full truncate text-[9px] font-mono uppercase tracking-[0.16em] text-[#F3F1EA]/70">
                {directorOrCreator}
              </p>
            ) : (
              <span className="text-[#E5A93C]/70">
                {mediaType === "movie" ? <Film className="h-3 w-3" /> : <Tv className="h-3 w-3" />}
              </span>
            )}
          </div>
        </div>
      )}

      {showTypeBadge && (
        <span className="absolute left-2 top-2 z-20 inline-flex items-center gap-1 rounded bg-[#0A0A0D]/80 px-1.5 py-0.5 text-[10px] font-mono uppercase tracking-wider text-[#F3F1EA]/90 backdrop-blur-sm border border-white/10">
          {mediaType === "movie" ? (
            <>
              <Film className="h-2.5 w-2.5 text-[#E5A93C]" />
              Film
            </>
          ) : (
            <>
              <Tv className="h-2.5 w-2.5 text-[#C84B52]" />
              TV
            </>
          )}
        </span>
      )}
    </div>
  );
}
