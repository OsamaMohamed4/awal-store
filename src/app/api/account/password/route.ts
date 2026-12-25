import { eq } from "drizzle-orm";
import { db, users } from "@/db";
import { passwordChangeSchema } from "@/lib/validation";
import { createSession, destroyUserSessions } from "@/server/auth";
import { hashPassword, verifyPassword } from "@/server/crypto";
import { AppError, route } from "@/server/http";
import { setFlag } from "@/server/settings";
export const POST = route({ auth: "user", body: passwordChangeSchema, limit: { name: "pw", max: 10, windowMs: 15 * 60_000 } }, async ({ body, user }) => {
  const [u] = await db.select().from(users).where(eq(users.id, user!.id));
  if (!(await verifyPassword(body.current, u.passwordHash))) throw new AppError("كلمة السر الحالية مش صحيحة", 422, { current: "كلمة السر الحالية مش صحيحة" });
  await db.update(users).set({ passwordHash: await hashPassword(body.next) }).where(eq(users.id, u.id));
  await destroyUserSessions(u.id);
  await createSession(u);
  if (u.role === "admin") await setFlag("defaultAdminPassword", false);
  return true;
});
