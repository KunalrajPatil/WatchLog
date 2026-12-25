import Link from "next/link";
import { eq, inArray } from "drizzle-orm";
import { db, ensureDatabaseReady } from "@/db";
import { groupMembers, groups, users, watchLogs } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { GroupsClient, type GroupSummary } from "@/components/GroupsClient";

export const dynamic = "force-dynamic";

export default async function GroupsPage() {
  await ensureDatabaseReady();
  const user = await getSessionUser();

  if (!user) {
    return (
      <AppShell user={null}>
        <div className="mx-auto max-w-lg rounded-3xl border border-white/10 bg-[#131318] p-10 text-center space-y-4">
          <h1 className="font-serif text-4xl text-[#F3F1EA]">Friend Clubs</h1>
          <p className="text-sm text-[#9A968C]">
            Sign in to create a movie club, share an invite code, and browse every film and series your friends have logged.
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
    .select({ group: groups, role: groupMembers.role })
    .from(groupMembers)
    .innerJoin(groups, eq(groupMembers.groupId, groups.id))
    .where(eq(groupMembers.userId, user.id));

  let summaries: GroupSummary[] = [];

  if (memberships.length > 0) {
    const groupIds = memberships.map((m) => m.group.id);
    const allMembers = await db
      .select({
        groupId: groupMembers.groupId,
        id: users.id,
        name: users.name,
        username: users.username,
        avatarColor: users.avatarColor,
      })
      .from(groupMembers)
      .innerJoin(users, eq(groupMembers.userId, users.id))
      .where(inArray(groupMembers.groupId, groupIds));

    const userIds = Array.from(new Set(allMembers.map((m) => m.id)));
    const logs =
      userIds.length > 0
        ? await db
            .select({ userId: watchLogs.userId, status: watchLogs.status })
            .from(watchLogs)
            .where(inArray(watchLogs.userId, userIds))
        : [];

    const countMap = new Map<string, number>();
    for (const l of logs) {
      if (l.status === "watched" || l.status === "watching") {
        countMap.set(l.userId, (countMap.get(l.userId) ?? 0) + 1);
      }
    }

    summaries = memberships.map(({ group, role }) => {
      const members = allMembers.filter((m) => m.groupId === group.id);
      return {
        id: group.id,
        name: group.name,
        description: group.description,
        inviteCode: group.inviteCode,
        themeColor: group.themeColor,
        myRole: role,
        memberCount: members.length,
        totalLogs: members.reduce((acc, m) => acc + (countMap.get(m.id) ?? 0), 0),
        members: members.map((m) => ({
          id: m.id,
          name: m.name,
          username: m.username,
          avatarColor: m.avatarColor,
        })),
      };
    });
  }

  return (
    <AppShell user={user}>
      <GroupsClient initialGroups={summaries} />
    </AppShell>
  );
}
