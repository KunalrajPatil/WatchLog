import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db, ensureDatabaseReady } from "@/db";
import { episodeLogs, watchLogs } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ mediaId: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    await ensureDatabaseReady();
    const { mediaId: rawId } = await context.params;
    const mediaId = decodeURIComponent(rawId);
    const { searchParams } = new URL(request.url);
    const clearEpisodes = searchParams.get("clearEpisodes") === "true";

    await db
      .delete(watchLogs)
      .where(and(eq(watchLogs.userId, user.id), eq(watchLogs.mediaId, mediaId)));

    if (clearEpisodes) {
      await db
        .delete(episodeLogs)
        .where(and(eq(episodeLogs.userId, user.id), eq(episodeLogs.mediaId, mediaId)));
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete log error:", err);
    return NextResponse.json({ error: "Could not remove log." }, { status: 500 });
  }
}
