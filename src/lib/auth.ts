import { cookies } from "next/headers";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users, type UserRow } from "@/db/schema";

export const SESSION_COOKIE = "bukvitsa_session";
const SESSION_DAYS = 30;

export type SessionUser = {
  id: number;
  name: string;
  login: string;
  role: "student" | "teacher";
  grade: number | null;
};

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.insert(sessions).values({ id: token, userId, expiresAt });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.VERCEL === "1",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.delete(sessions).where(eq(sessions.id, token));
  }
  jar.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const jar = await cookies();
    const token = jar.get(SESSION_COOKIE)?.value;
    if (!token) return null;
    const rows = await db
      .select({
        id: users.id,
        name: users.name,
        login: users.login,
        role: users.role,
        grade: users.grade,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(and(eq(sessions.id, token), gt(sessions.expiresAt, new Date())))
      .limit(1);
    if (!rows.length) return null;
    const r = rows[0];
    return {
      id: r.id,
      name: r.name,
      login: r.login,
      role: r.role === "teacher" ? "teacher" : "student",
      grade: r.grade,
    };
  } catch {
    return null;
  }
}

export function canEditItem(
  user: SessionUser | null,
  authorId: number | null | undefined
): boolean {
  if (!user) return false;
  if (user.role === "teacher") return true;
  if (authorId === null || authorId === undefined) return false; // catalog items belong to editorial team
  return authorId === user.id;
}

export async function findUserByLogin(login: string): Promise<UserRow | undefined> {
  const normalized = login.trim().toLowerCase();
  const rows = await db.select().from(users).where(eq(users.login, normalized)).limit(1);
  return rows[0];
}
