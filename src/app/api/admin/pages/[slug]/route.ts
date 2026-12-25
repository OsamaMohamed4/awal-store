import { eq } from "drizzle-orm";
import { db, pages } from "@/db";
import { pageSchema } from "@/lib/validation";
import { AppError, route } from "@/server/http";
export const PUT = route<typeof pageSchema, { slug: string }>({ auth: "admin", body: pageSchema }, async ({ params, body }) => {
  if (!(await db.update(pages).set(body).where(eq(pages.slug, params.slug)).returning()).length) throw new AppError("الصفحة مش موجودة", 404);
  return true;
});
