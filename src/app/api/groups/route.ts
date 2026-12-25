import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { eq, inArray } from "drizzle-orm";
import { db, ensureDatabaseReady } from "@/db";
import { groupMembers, groups, users, watchLogs } from "@/db/schema";
import { generateInviteCode, getSessionUser } from "@/lib/auth";
import { createGroupSchema } from "@/lib/validation";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    await ensureDatabaseReady();

    const memberships = await db
      .select({
        group: groups,
        role: groupMembers.role,
      })
      .from(groupMembers)
      .innerJoin(groups, eq(groupMembers.groupId, groups.id))
      .where(eq(groupMembers.userId, user.id));

    if (memberships.length === 0) {
      return NextResponse.json({ groups: [] });
    }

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

    const memberIds = Array.from(new Set(allMembers.map((m) => m.id)));
    const allLogs =
      memberIds.length > 0
        ? await db
            .select({ userId: watchLogs.userId, status: watchLogs.status })
            .from(watchLogs)
            .where(inArray(watchLogs.userId, memberIds))
        : [];

    const logCountByUser = new Map<string, number>();
    for (const l of allLogs) {
      if (l.status === "watched" || l.status === "watching") {
        logCountByUser.set(l.userId, (logCountByUser.get(l.userId) ?? 0) + 1);
      }
    }

    const result = memberships.map(({ group, role }) => {
      const members = allMembers.filter((m) => m.groupId === group.id);
      const totalLogs = members.reduce(
        (acc, m) => acc + (logCountByUser.get(m.id) ?? 0),
        0
      );
      return {
        ...group,
        myRole: role,
        memberCount: members.length,
        totalLogs,
        members: members.map((m) => ({
          id: m.id,
          name: m.name,
          username: m.username,
          avatarColor: m.avatarColor,
        })),
      };
    });

    return NextResponse.json({ groups: result });
  } catch (err) {
    console.error("Groups GET error:", err);
    return NextResponse.json({ error: "Could not load groups." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    await ensureDatabaseReady();
    const body = await request.json().catch(() => null);
    const parsed = createGroupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid group details." },
        { status: 400 }
      );
    }

    const id = `group_${randomUUID()}`;
    const inviteCode = generateInviteCode();
    const createdAt = new Date().toISOString();

    await db.insert(groups).values({
      id,
      name: parsed.data.name,
      description: parsed.data.description ?? "",
      inviteCode,
      themeColor: parsed.data.themeColor ?? "#E5A93C",
      createdById: user.id,
      createdAt,
    });

    await db.insert(groupMembers).values({
      id: `gm_${randomUUID()}`,
      groupId: id,
      userId: user.id,
      role: "owner",
      joinedAt: createdAt,
    });

    return NextResponse.json(
      {
        group: {
          id,
          name: parsed.data.name,
          description: parsed.data.description ?? "",
          inviteCode,
          themeColor: parsed.data.themeColor ?? "#E5A93C",
          createdById: user.id,
          createdAt,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create group error:", err);
    return NextResponse.json({ error: "Could not create group." }, { status: 500 });
  }
}
