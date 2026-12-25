import { createHash, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { and, eq, gt } from "drizzle-orm";
import { db, ensureDatabaseReady } from "@/db";
import { sessions, users } from "@/db/schema";

export const SESSION_COOKIE_NAME = "watchlog_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days

export interface PublicUser {
  id: string;
  name: string;
  username: string;
  email: string;
  avatarColor: string;
  bio: string;
  createdAt: string;
}

export interface PeerUser {
  id: string;
  name: string;
  username: string;
  avatarColor: string;
  bio: string;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const derived = scryptSync(password, salt, 64);
    const stored = Buffer.from(keyHex, "hex");
    if (derived.length !== stored.length) return false;
    return timingSafeEqual(derived, stored);
  } catch {
    return false;
  }
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string): Promise<{ token: string; expiresAt: number }> {
  await ensureDatabaseReady();
  const token = randomBytes(32).toString("base64url");
  const hashedId = hashSessionToken(token);
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;

  await db.insert(sessions).values({
    id: hashedId,
    userId,
    expiresAt,
    createdAt: new Date(now).toISOString(),
  });

  return { token, expiresAt };
}

export function isSecureRequest(request?: Request): boolean {
  if (process.env.COOKIE_SECURE === "true") return true;
  if (!request) return false;
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto) return forwardedProto.split(",")[0].trim() === "https";
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return false;
  }
}

export function attachSessionCookie(
  response: NextResponse,
  token: string,
  expiresAt: number,
  request?: Request
): void {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt),
    secure: isSecureRequest(request),
  });
}

export function clearSessionCookie(response: NextResponse, request?: Request): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure: isSecureRequest(request),
  });
}

export async function destroySessionByToken(token: string | undefined): Promise<void> {
  if (!token) return;
  await ensureDatabaseReady();
  const hashedId = hashSessionToken(token);
  await db.delete(sessions).where(eq(sessions.id, hashedId));
}

export async function getSessionUser(): Promise<PublicUser | null> {
  await ensureDatabaseReady();
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const hashedId = hashSessionToken(rawToken);
  const now = Date.now();

  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      username: users.username,
      email: users.email,
      avatarColor: users.avatarColor,
      bio: users.bio,
      createdAt: users.createdAt,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.id, hashedId), gt(sessions.expiresAt, now)))
    .limit(1);

  return rows[0] ?? null;
}

export function generateInviteCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(8);
  let out = "";
  for (let i = 0; i < 8; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}
