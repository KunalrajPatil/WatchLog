"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Clapperboard, Loader2, Sparkles } from "lucide-react";

const DEMO_ACCOUNTS = [
  { name: "Maya Chen", email: "maya@watchlog.demo", note: "Sci-fi & Severance logs" },
  { name: "Arjun Rao", email: "arjun@watchlog.demo", note: "Shōgun & The Bear logs" },
  { name: "Elena Vance", email: "elena@watchlog.demo", note: "Chernobyl & Arcane logs" },
];

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [bio, setBio] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submitForm(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : { name, username: username.toLowerCase().trim(), email, password, bio };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function quickDemoSignIn(demoEmail: string) {
    setEmail(demoEmail);
    setPassword("cinema123");
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: demoEmail, password: "cinema123" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Demo account not seeded yet. Run npm run db:seed.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6 animate-fade-in-up">
        <div className="text-center space-y-3">
          <Link href="/" className="inline-flex items-center gap-2.5 group">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5A93C]/35 bg-[#E5A93C]/12 text-[#E5A93C]">
              <Clapperboard className="h-5 w-5" />
            </span>
          </Link>
          <h1 className="font-serif text-4xl tracking-tight text-[#F3F1EA]">
            {mode === "login" ? "Welcome back to the reel" : "Claim your screening seat"}
          </h1>
          <p className="text-sm text-[#9A968C]">
            {mode === "login"
              ? "Sign in to log films, track episodes, and sync with your friend club."
              : "Create your account to build your diary, invite friends, and save your annual Wrapped."}
          </p>
        </div>

        <form
          onSubmit={submitForm}
          className="rounded-2xl border border-white/10 bg-[#131318]/90 p-6 sm:p-7 shadow-2xl space-y-4 backdrop-blur-xl"
        >
          {error && (
            <div className="rounded-lg border border-[#C84B52]/40 bg-[#C84B52]/12 px-3.5 py-2.5 text-sm text-[#F2A0A5]">
              {error}
            </div>
          )}

          {mode === "register" && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-xs font-mono uppercase tracking-wider text-[#9A968C]">
                  Full Name
                </span>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Maya Chen"
                  className="w-full rounded-lg border border-white/12 bg-[#0E0E13] px-3.5 py-2.5 text-sm text-[#F3F1EA] placeholder:text-[#66635B] focus:border-[#E5A93C]/60 focus:outline-none"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-mono uppercase tracking-wider text-[#9A968C]">
                  Username
                </span>
                <input
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="mayachen"
                  className="w-full rounded-lg border border-white/12 bg-[#0E0E13] px-3.5 py-2.5 text-sm text-[#F3F1EA] placeholder:text-[#66635B] focus:border-[#E5A93C]/60 focus:outline-none"
                />
              </label>
            </div>
          )}

          <label className="block space-y-1.5">
            <span className="text-xs font-mono uppercase tracking-wider text-[#9A968C]">
              Email
            </span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-white/12 bg-[#0E0E13] px-3.5 py-2.5 text-sm text-[#F3F1EA] placeholder:text-[#66635B] focus:border-[#E5A93C]/60 focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-mono uppercase tracking-wider text-[#9A968C]">
              Password
            </span>
            <input
              type="password"
              required
              minLength={mode === "register" ? 6 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "register" ? "At least 6 characters" : "••••••••"}
              className="w-full rounded-lg border border-white/12 bg-[#0E0E13] px-3.5 py-2.5 text-sm text-[#F3F1EA] placeholder:text-[#66635B] focus:border-[#E5A93C]/60 focus:outline-none"
            />
          </label>

          {mode === "register" && (
            <label className="block space-y-1.5">
              <span className="text-xs font-mono uppercase tracking-wider text-[#9A968C]">
                Short Bio (optional)
              </span>
              <input
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Sci-fi, Criterion classics, late-night miniseries..."
                className="w-full rounded-lg border border-white/12 bg-[#0E0E13] px-3.5 py-2.5 text-sm text-[#F3F1EA] placeholder:text-[#66635B] focus:border-[#E5A93C]/60 focus:outline-none"
              />
            </label>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#E5A93C] px-4 py-2.5 text-sm font-semibold text-[#0A0A0D] transition hover:bg-[#F2C263] disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                {mode === "login" ? "Sign In" : "Create Account"}
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>

          <p className="text-center text-xs text-[#9A968C]">
            {mode === "login" ? (
              <>
                New to WatchLog?{" "}
                <Link href="/register" className="text-[#F2C263] hover:underline">
                  Create an account
                </Link>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <Link href="/login" className="text-[#F2C263] hover:underline">
                  Sign in
                </Link>
              </>
            )}
          </p>
        </form>

        {mode === "login" && (
          <div className="rounded-2xl border border-white/[0.08] bg-[#111116]/70 p-4 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-[#9A968C]">
              <span className="inline-flex items-center gap-1.5 text-[#E5A93C]">
                <Sparkles className="h-3 w-3" /> Demo Screening Club
              </span>
              <span>pw: cinema123</span>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {DEMO_ACCOUNTS.map((acct) => (
                <button
                  key={acct.email}
                  type="button"
                  disabled={loading}
                  onClick={() => quickDemoSignIn(acct.email)}
                  className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-[#17171E] px-3 py-2 text-left text-xs transition hover:border-[#E5A93C]/45 hover:bg-[#1E1E27]"
                >
                  <div>
                    <p className="font-medium text-[#F3F1EA]">{acct.name}</p>
                    <p className="text-[11px] text-[#8F8B82]">{acct.note}</p>
                  </div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#E5A93C]">
                    Enter →
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
