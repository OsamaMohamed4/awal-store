import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt, lt, or } from "drizzle-orm";
import { db, sessions, users } from "@/db";
import { siteUrl } from "@/lib/config";
import { randomToken, sha256 } from "./crypto";

const COOKIE = "awel_session";
const TTL = { customer: 30 * 86400_000, admin: 12 * 3600_000 };
export type CurrentUser = { id: string; name: string; email: string | null; phone: string | null; role: "customer" | "admin" };

export const cookieOptions = (maxAgeMs: number) => ({
  httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: Math.floor(maxAgeMs / 1000),
  secure: siteUrl.startsWith("https://"),
});

export const getUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [row] = await db.select({ id: users.id, name: users.name, email: users.email, phone: users.phone, role: users.role })
    .from(sessions).innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, sha256(token)), gt(sessions.expiresAt, Date.now())));
  return row ?? null;
});

export async function createSession(user: { id: string; role: "customer" | "admin" }) {
  const token = randomToken(), ttl = TTL[user.role];
  await db.delete(sessions).where(lt(sessions.expiresAt, Date.now()));
  await db.insert(sessions).values({ tokenHash: sha256(token), userId: user.id, expiresAt: Date.now() + ttl });
  (await cookies()).set(COOKIE, token, cookieOptions(ttl));
}
export async function destroySession() {
  const jar = await cookies(), token = jar.get(COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.tokenHash, sha256(token)));
  jar.delete(COOKIE);
}
export const destroyUserSessions = (userId: string) => db.delete(sessions).where(eq(sessions.userId, userId));

/** حارس صفحات الإدارة: بيتنادى في كل صفحة، مش في الـ layout بس */
export async function requireAdmin() {
  const u = await getUser();
  if (!u) redirect("/admin/login");
  if (u.role !== "admin") redirect("/");
  return u;
}
export async function requireCustomer(next: string) {
  const u = await getUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(next)}`);
  return u;
}
export async function findByLogin(login: string, phone: string | null) {
  const email = login.trim().toLowerCase();
  const [u] = await db.select().from(users).where(phone ? or(eq(users.phone, phone), eq(users.email, email)) : eq(users.email, email));
  return u ?? null;
}
