import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db, ensureDatabaseReady } from "@/db";
import { groupMembers } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { generateAndPersistWrapped } from "@/lib/ai/wrapped-generator";
import { generateWrappedSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    await ensureDatabaseReady();
    const body = await request.json().catch(() => null);
    const parsed = generateWrappedSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid Wrapped request." },
        { status: 400 }
      );
    }

    const { year, scope, groupId } = parsed.data;

    if (scope === "group") {
      if (!groupId) {
        return NextResponse.json({ error: "Select a group for group Wrapped." }, { status: 400 });
      }
      const [membership] = await db
        .select()
        .from(groupMembers)
        .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, user.id)))
        .limit(1);
      if (!membership) {
        return NextResponse.json({ error: "Access denied for this group." }, { status: 403 });
      }
    }

    const snapshot = await generateAndPersistWrapped({
      year,
      scope,
      userId: user.id,
      groupId: scope === "group" ? groupId : undefined,
    });

    return NextResponse.json({ snapshot });
  } catch (err) {
    console.error("Wrapped generate error:", err);
    return NextResponse.json({ error: "Could not generate Wrapped snapshot." }, { status: 500 });
  }
}
