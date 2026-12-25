import { cn } from "@/lib/utils";

export function WatchLogLogo({
  className,
  size = 36,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0 drop-shadow-sm", className)}
    >
      <defs>
        <radialGradient id="wl-bg" cx="35%" cy="22%" r="85%">
          <stop offset="0%" stopColor="#241D14" />
          <stop offset="65%" stopColor="#111116" />
          <stop offset="100%" stopColor="#09090C" />
        </radialGradient>
        <linearGradient id="wl-gold" x1="12" y1="10" x2="52" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F6D078" />
          <stop offset="55%" stopColor="#E5A93C" />
          <stop offset="100%" stopColor="#C4831D" />
        </linearGradient>
      </defs>

      <rect x="2" y="2" width="60" height="60" rx="15" fill="url(#wl-bg)" />
      <rect
        x="2.75"
        y="2.75"
        width="58.5"
        height="58.5"
        rx="14.25"
        stroke="url(#wl-gold)"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />

      <path
        d="M30 48H49.5C51.5 48 53 46.8 53.8 45.2"
        stroke="url(#wl-gold)"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <rect x="37" y="46.9" width="3" height="2.2" rx="0.7" fill="#0B0B0F" />
      <rect x="43" y="46.9" width="3" height="2.2" rx="0.7" fill="#0B0B0F" />

      <circle cx="30" cy="30" r="18" fill="url(#wl-gold)" />
      <circle cx="30" cy="30" r="14.5" stroke="#0B0B0F" strokeOpacity="0.22" strokeWidth="1.2" />

      <circle cx="30" cy="20.8" r="3.4" fill="#0E0E13" />
      <circle cx="38.75" cy="27.16" r="3.4" fill="#0E0E13" />
      <circle cx="35.41" cy="37.44" r="3.4" fill="#0E0E13" />
      <circle cx="24.59" cy="37.44" r="3.4" fill="#0E0E13" />
      <circle cx="21.25" cy="27.16" r="3.4" fill="#0E0E13" />

      <circle cx="30" cy="30" r="3.3" fill="#0E0E13" />
      <circle cx="30" cy="30" r="1.4" fill="#F6D078" />
    </svg>
  );
}
