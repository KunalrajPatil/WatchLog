"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export function SpoilerText({
  text,
  isSpoiler,
  className,
}: {
  text: string;
  isSpoiler: boolean;
  className?: string;
}) {
  const [revealed, setRevealed] = useState(!isSpoiler);

  if (!isSpoiler || revealed) {
    return (
      <div className={className}>
        <p className="whitespace-pre-wrap leading-relaxed text-[#E7E3D8]">{text}</p>
        {isSpoiler && (
          <button
            type="button"
            onClick={() => setRevealed(false)}
            className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-wider text-[#9A968C] hover:text-[#F3F1EA]"
          >
            <EyeOff className="h-3 w-3" /> Hide spoiler
          </button>
        )}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setRevealed(true)}
      className="group flex w-full items-center justify-between rounded-lg border border-[#C84B52]/30 bg-[#C84B52]/10 px-3.5 py-2.5 text-left transition hover:bg-[#C84B52]/16"
    >
      <span className="flex items-center gap-2 text-xs font-medium text-[#E8858A]">
        <Eye className="h-3.5 w-3.5" />
        Contains spoilers — click to reveal review
      </span>
      <span className="font-mono text-[10px] uppercase tracking-wider text-[#E8858A]/70 group-hover:text-[#E8858A]">
        Reveal
      </span>
    </button>
  );
}
