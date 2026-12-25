import { and, eq } from "drizzle-orm";
import { db, orders } from "@/db";
import { trackSchema } from "@/lib/validation";
import { AppError, route } from "@/server/http";
export const POST = route({ body: trackSchema, limit: { name: "track", max: 15, windowMs: 15 * 60_000 } }, async ({ body }) => {
  const [o] = await db.select().from(orders).where(and(eq(orders.number, body.number), eq(orders.phone, body.phone)));
  if (!o) throw new AppError("مالقيناش طلب بالرقم والموبايل دول. راجعهم وجرب تاني.", 404);
  return { url: `/orders/${o.number}?k=${o.viewKey}` };
});
