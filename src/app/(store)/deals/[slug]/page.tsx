import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CampaignView } from "@/components/campaign-view";
import type { Params } from "@/components/listing";
import { getCampaign, getPublicCampaigns } from "@/server/catalog";
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Params> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { const c = await getCampaign((await params).slug); return c ? { title: c.name } : {}; }
export default async function Page({ params, searchParams }: Props) {
  const c = await getCampaign((await params).slug);
  if (!c) notFound();
  return <CampaignView c={c} others={(await getPublicCampaigns()).filter((x) => x.id !== c.id)} sp={await searchParams} path={`/deals/${c.slug}`} />;
}
