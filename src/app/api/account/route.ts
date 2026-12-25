import { and, eq, ne, or } from "drizzle-orm";
import { db, users } from "@/db";
import { profileSchema } from "@/lib/validation";
import { AppError, route } from "@/server/http";
export const PUT = route({ auth: "user", body: profileSchema }, async ({ body, user }) => {
  const [hit] = await db.select().from(users).where(and(ne(users.id, user!.id), body.email ? or(eq(users.phone, body.phone), eq(users.email, body.email)) : eq(users.phone, body.phone)));
  if (hit) throw new AppError("البيانات دي مستخدمة في حساب تاني", 409, hit.phone === body.phone ? { phone: "الرقم ده مستخدم في حساب تاني" } : { email: "البريد ده مستخدم في حساب تاني" });
  await db.update(users).set({ name: body.name, phone: body.phone, email: body.email || null }).where(eq(users.id, user!.id));
  return true;
});
