import type { Metadata } from "next";
import Link from "next/link";
import { CampaignView } from "@/components/campaign-view";
import { Empty } from "@/components/ui";
import type { Params } from "@/components/listing";
import { formatDayMonth } from "@/lib/dates";
import { getActiveCampaigns, getPublicCampaigns } from "@/server/catalog";
export const metadata: Metadata = { title: "عروض الشهر", description: "كل المنتجات اللي عليها خصم الشهر ده، والسعر قبل وبعد." };
export default async function DealsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const [active, all, sp] = await Promise.all([getActiveCampaigns(), getPublicCampaigns(), searchParams]);
  const next = all.filter((c) => c.startsAt > Date.now()).at(-1);
  if (!active.length) return <Empty page title="العروض الجديدة لسه مانزلتش" text={next ? `${next.name} هتبدأ يوم ${formatDayMonth(next.startsAt)}.` : "مفيش حملة شغالة دلوقتي. ارجع أول الشهر."}><Link href="/products" className="btn btn-ink">كل المنتجات</Link></Empty>;
  return <CampaignView c={active[0]} others={all.filter((c) => c.id !== active[0].id)} sp={sp} path="/deals" />;
}
