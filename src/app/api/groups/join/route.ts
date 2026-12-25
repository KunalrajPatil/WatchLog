import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { and, eq } from "drizzle-orm";
import { db, ensureDatabaseReady } from "@/db";
import { groupMembers, groups } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { joinGroupSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    await ensureDatabaseReady();
    const body = await request.json().catch(() => null);
    const parsed = joinGroupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid invite code." },
        { status: 400 }
      );
    }

    const [group] = await db
      .select()
      .from(groups)
      .where(eq(groups.inviteCode, parsed.data.inviteCode))
      .limit(1);

    if (!group) {
      return NextResponse.json(
        { error: "No group found with that invite code." },
        { status: 404 }
      );
    }

    const [existing] = await db
      .select()
      .from(groupMembers)
      .where(and(eq(groupMembers.groupId, group.id), eq(groupMembers.userId, user.id)))
      .limit(1);

    if (!existing) {
      await db.insert(groupMembers).values({
        id: `gm_${randomUUID()}`,
        groupId: group.id,
        userId: user.id,
        role: "member",
        joinedAt: new Date().toISOString(),
      });
    }

    return NextResponse.json({
      group,
      alreadyMember: Boolean(existing),
    });
  } catch (err) {
    console.error("Join group error:", err);
    return NextResponse.json({ error: "Could not join group." }, { status: 500 });
  }
}
