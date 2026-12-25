import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { eq, or } from "drizzle-orm";
import { db, ensureDatabaseReady } from "@/db";
import { users } from "@/db/schema";
import { attachSessionCookie, createSession, hashPassword } from "@/lib/auth";
import { registerSchema } from "@/lib/validation";
import { AVATAR_PALETTE } from "@/lib/utils";

export async function POST(request: Request) {
  try {
    await ensureDatabaseReady();
    const body = await request.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid registration details" },
        { status: 400 }
      );
    }

    const { name, username, email, password, bio } = parsed.data;

    const existing = await db
      .select({ id: users.id, email: users.email, username: users.username })
      .from(users)
      .where(or(eq(users.email, email), eq(users.username, username)))
      .limit(1);

    if (existing.length > 0) {
      const conflictField = existing[0].email === email ? "email" : "username";
      return NextResponse.json(
        { error: `An account with that ${conflictField} already exists.` },
        { status: 409 }
      );
    }

    const id = `user_${randomUUID()}`;
    const createdAt = new Date().toISOString();
    const avatarColor = AVATAR_PALETTE[Math.floor(Math.random() * AVATAR_PALETTE.length)];
    const passwordHash = hashPassword(password);

    await db.insert(users).values({
      id,
      name,
      username,
      email,
      passwordHash,
      avatarColor,
      bio: bio ?? "",
      createdAt,
    });

    const { token, expiresAt } = await createSession(id);
    const response = NextResponse.json(
      {
        user: { id, name, username, email, avatarColor, bio: bio ?? "", createdAt },
      },
      { status: 201 }
    );
    attachSessionCookie(response, token, expiresAt, request);
    return response;
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Could not create account." }, { status: 500 });
  }
}
