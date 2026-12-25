"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bookmark,
  Clapperboard,
  Compass,
  LogIn,
  LogOut,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AvatarBadge } from "./Badges";
import type { PublicUser } from "@/lib/auth";

const NAV_ITEMS = [
  { href: "/", label: "Discover", icon: Compass },
  { href: "/search", label: "Search & Log", icon: Search },
  { href: "/diary", label: "My Diary", icon: Bookmark },
  { href: "/groups", label: "Friend Clubs", icon: Users },
  { href: "/wrapped", label: "Wrapped", icon: Sparkles, accent: true },
];

export function AppShell({
  user,
  children,
}: {
  user: PublicUser | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Sticky cinema marquee top navigation */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0A0A0D]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="group flex items-center gap-2.5 text-[#F3F1EA] shrink-0"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5A93C]/35 bg-[#E5A93C]/12 text-[#E5A93C] shadow-inner transition group-hover:bg-[#E5A93C]/20">
              <Clapperboard className="h-4.5 w-4.5" />
            </span>
            <div className="flex flex-col leading-none">
              <span className="font-serif text-xl tracking-wide text-[#F3F1EA]">
                WatchLog
              </span>
              <span className="text-[9px] font-mono uppercase tracking-[0.26em] text-[#9A968C]">
                Cinema Diary
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#131318]/90 p-1">
            {NAV_ITEMS.map(({ href, label, icon: Icon, accent }) => {
              const active =
                href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-all",
                    active
                      ? "bg-[#F3F1EA] text-[#0A0A0D] shadow-sm"
                      : accent
                        ? "text-[#F2C263] hover:bg-[#E5A93C]/12"
                        : "text-[#A7A298] hover:bg-white/[0.06] hover:text-[#F3F1EA]"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <>
                <Link
                  href="/diary"
                  className="hidden sm:flex items-center gap-2 rounded-full border border-white/10 bg-[#17171E] py-1 pl-1 pr-3 text-sm transition hover:border-[#E5A93C]/40"
                >
                  <AvatarBadge name={user.name} color={user.avatarColor} size="xs" />
                  <span className="max-w-[120px] truncate text-[#F3F1EA]">
                    {user.name.split(" ")[0]}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign out"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#17171E] text-[#9A968C] transition hover:border-[#C84B52]/40 hover:text-[#F3F1EA]"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium text-[#D8D4C9] transition hover:text-[#F3F1EA]"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center rounded-full bg-[#E5A93C] px-4 py-1.5 text-sm font-semibold text-[#0A0A0D] transition hover:bg-[#F2C263]"
                >
                  Join Free
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 pb-24 pt-6 sm:px-6 sm:pt-8 md:pb-14 lg:px-8">
        {children}
      </main>

      {/* Subtle cinema footer */}
      <footer className="hidden md:block border-t border-white/[0.06] bg-[#0A0A0D]/60">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 text-xs text-[#7A766E] lg:px-8">
          <p className="font-mono uppercase tracking-[0.18em]">
            WatchLog · 35mm Personal Archive
          </p>
          <p>
            Free live search via Cinemeta · Optional OMDb / TMDB · AI Wrapped ready for Gemini / OpenAI
          </p>
        </div>
      </footer>

      {/* Mobile bottom tab bar for quick episode logging */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-white/[0.08] bg-[#0A0A0D]/95 px-2 py-2 backdrop-blur-xl md:hidden">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex flex-col items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-medium transition",
                active ? "text-[#E5A93C]" : "text-[#8F8B82]"
              )}
            >
              <Icon className="h-4.5 w-4.5" />
              <span>{label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
