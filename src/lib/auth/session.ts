import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { signToken, verifyToken } from "./tokens";
import type { User } from "@prisma/client";

const COOKIE = "fr_session";
const SESSION_TTL_MS = 30 * 24 * 3600 * 1000;

export async function createSession(userId: string): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIE, signToken(userId, SESSION_TTL_MS), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_TTL_MS / 1000,
    path: "/",
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const userId = verifyToken(token);
  if (!userId) return null;
  return db.user.findUnique({ where: { id: userId } });
}

export function isSubscriber(user: User | null): boolean {
  return Boolean(user && user.plan !== "none" && user.status === "active");
}
