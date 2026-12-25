import { eq } from "drizzle-orm";
import { db, shippingRates } from "@/db";
import { shippingSchema } from "@/lib/validation";
import { route } from "@/server/http";
export const PUT = route({ auth: "admin", body: shippingSchema }, async ({ body }) => {
  await db.transaction(async (tx) => { for (const r of body.rates) await tx.update(shippingRates).set({ fee: r.fee, active: r.active }).where(eq(shippingRates.governorate, r.governorate)); });
  return true;
});
