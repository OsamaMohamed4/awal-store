import type { Metadata } from "next";
import { CampaignForm } from "@/components/admin/campaign-form";
import { PageHead } from "@/components/admin/shell";
import { addMonths, cairoParts, daysInMonth } from "@/lib/dates";
import { MONTHS } from "@/lib/format";
import { requireAdmin } from "@/server/auth";
import { getCategories } from "@/server/catalog";
export const metadata: Metadata = { title: "حملة جديدة" };
export default async function Page() {
  await requireAdmin();
  const p = cairoParts(Date.now()), n = addMonths(p.year, p.month, 1), mm = String(n.month).padStart(2, "0"); // الافتراضي: الشهر الجاي كامل
  return <><PageHead title="حملة جديدة" text="المواعيد متظبطة على الشهر الجاي، وتقدر تغيرها." /><CampaignForm categories={(await getCategories()).filter((c) => !c.parentId)} initial={{ name: `عروض ${MONTHS[n.month - 1]}`, slug: "", headline: "", description: "", color: "#8FD3FF", startDate: `${n.year}-${mm}-01`, endDate: `${n.year}-${mm}-${daysInMonth(n.year, n.month)}`, state: "draft", items: [] }} /></>;
}
