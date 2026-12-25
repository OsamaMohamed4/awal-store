import { eq, or } from "drizzle-orm";
import { db, users } from "@/db";
import { registerSchema } from "@/lib/validation";
import { createSession } from "@/server/auth";
import { mergeGuestBasket } from "@/server/basket";
import { hashPassword } from "@/server/crypto";
import { AppError, route } from "@/server/http";

export const POST = route({ body: registerSchema, limit: { name: "register", max: 10, windowMs: 3600_000 } }, async ({ body }) => {
  const [hit] = await db.select().from(users).where(body.email ? or(eq(users.phone, body.phone), eq(users.email, body.email)) : eq(users.phone, body.phone));
  if (hit) throw new AppError("عندك حساب بالبيانات دي. سجل دخولك.", 409, hit.phone === body.phone ? { phone: "الرقم ده مسجل قبل كده" } : { email: "البريد ده مسجل قبل كده" });
  const [u] = await db.insert(users).values({ name: body.name, phone: body.phone, email: body.email || null, passwordHash: await hashPassword(body.password) }).returning();
  await mergeGuestBasket(u.id);
  await createSession(u);
  return { name: u.name, role: u.role };
});
