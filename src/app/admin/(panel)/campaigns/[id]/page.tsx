import type { Metadata } from "next";
import { asc, eq, sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import { CampaignActions } from "@/components/admin/campaign-actions";
import { CampaignForm } from "@/components/admin/campaign-form";
import { PageHead } from "@/components/admin/shell";
import { campaignItems, campaigns, db, products } from "@/db";
import { toDateInput } from "@/lib/dates";
import { CAMPAIGN_LABEL, campaignStatus } from "@/lib/pricing";
import { requireAdmin } from "@/server/auth";
import { getCategories } from "@/server/catalog";
export const metadata: Metadata = { title: "تعديل حملة" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params, [c] = await db.select().from(campaigns).where(eq(campaigns.id, id));
  if (!c) notFound();
  const items = await db.select({ id: products.id, name: products.name, basePrice: products.basePrice, discountPercent: products.discountPercent, status: products.status, percent: campaignItems.discountPercent, image: sql<string | null>`(select i.url from product_images i where i.product_id = products.id order by i.sort limit 1)` }).from(campaignItems).innerJoin(products, eq(products.id, campaignItems.productId)).where(eq(campaignItems.campaignId, id)).orderBy(asc(campaignItems.sort));
  const status = campaignStatus(c);
  return <><PageHead title={c.name} text={`الحالة: ${CAMPAIGN_LABEL[status]}`}><CampaignActions id={c.id} slug={c.slug} name={c.name} status={status} editing /></PageHead><CampaignForm key={`${c.id}-${c.state}`} categories={(await getCategories()).filter((x) => !x.parentId)} initial={{ id: c.id, name: c.name, slug: c.slug, headline: c.headline, description: c.description, color: c.color, startDate: toDateInput(c.startsAt), endDate: toDateInput(c.endsAt), state: c.state, items: items.map((i) => ({ ...i, percent: String(i.percent) })) }} /></>;
}
