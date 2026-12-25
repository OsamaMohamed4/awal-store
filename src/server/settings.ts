import { cache } from "react";
import { db, settings, shippingRates, pages } from "@/db";
import { asc, eq } from "drizzle-orm";

export type StoreSettings = {
  storeName: string; demoMode: boolean; phone: string; whatsapp: string; email: string; address: string; hours: string;
  facebook: string; instagram: string; tiktok: string; freeShippingOver: number;
};
export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: "أول الشهر", demoMode: true, phone: "", whatsapp: "", email: "", address: "", hours: "", facebook: "", instagram: "", tiktok: "", freeShippingOver: 150000,
};
export const getSettings = cache(async (): Promise<StoreSettings> => {
  const [row] = await db.select().from(settings).where(eq(settings.key, "store"));
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<StoreSettings>) ?? {}) };
});
export async function saveSettings(value: StoreSettings) {
  await db.insert(settings).values({ key: "store", value }).onConflictDoUpdate({ target: settings.key, set: { value } });
}
export async function getFlag(key: string) {
  const [row] = await db.select().from(settings).where(eq(settings.key, key));
  return row?.value === true;
}
export async function setFlag(key: string, value: boolean) {
  await db.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value } });
}
export const getShippingRates = () => db.select().from(shippingRates).orderBy(asc(shippingRates.sort));
export const getPages = cache(() => db.select().from(pages).orderBy(asc(pages.sort)));
