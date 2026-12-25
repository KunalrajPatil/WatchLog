import Link from "next/link";
import { eq } from "drizzle-orm";
import { db, ensureDatabaseReady } from "@/db";
import { groupMembers, groups } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { WrappedClient } from "@/components/WrappedClient";

export const dynamic = "force-dynamic";

export default async function WrappedPage({
  searchParams,
}: {
  searchParams: Promise<{ scope?: string; groupId?: string }>;
}) {
  await ensureDatabaseReady();
  const user = await getSessionUser();
  const params = await searchParams;

  if (!user) {
    return (
      <AppShell user={null}>
        <div className="mx-auto max-w-lg rounded-3xl border border-white/10 bg-[#131318] p-10 text-center space-y-4">
          <h1 className="font-serif text-4xl text-[#F3F1EA]">
            Year in Cinema Wrapped
          </h1>
          <p className="text-sm text-[#9A968C]">
            Sign in (or click one of the demo screening club accounts) to experience the interactive 2026 Wrapped deck and inspect the future AI prompt payload.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/login"
              className="rounded-full bg-[#E5A93C] px-5 py-2.5 text-sm font-semibold text-[#0A0A0D]"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="rounded-full border border-white/15 px-5 py-2.5 text-sm text-[#F3F1EA]"
            >
              Create Account
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const memberships = await db
    .select({ id: groups.id, name: groups.name })
    .from(groupMembers)
    .innerJoin(groups, eq(groupMembers.groupId, groups.id))
    .where(eq(groupMembers.userId, user.id));

  const initialScope: "personal" | "group" =
    params.scope === "group" && memberships.length > 0 ? "group" : "personal";
  const initialGroupId = memberships.some((m) => m.id === params.groupId)
    ? params.groupId
    : memberships[0]?.id;

  return (
    <AppShell user={user}>
      <WrappedClient
        groups={memberships}
        initialScope={initialScope}
        initialGroupId={initialGroupId}
      />
    </AppShell>
  );
}
