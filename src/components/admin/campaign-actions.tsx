"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import type { CampaignStatus } from "@/lib/pricing";
import { useForm } from "../form";
import { useToast } from "../toast";

export function CampaignActions({ id, slug, name, status, editing }: { id: string; slug: string; name: string; status: CampaignStatus; editing?: boolean }) {
  const router = useRouter(), toast = useToast(), f = useForm();
  const act = (fn: () => Promise<unknown>, ok: string) => f.run(async () => { try { await fn(); toast(ok); router.refresh(); } catch (e) { toast((e as Error).message, { kind: "error" }); } });
  const state = (s: string) => api(`/api/admin/campaigns/${id}`, { method: "PATCH", body: { state: s } });
  const b = "btn btn-sm btn-ghost";
  return (
    <div className="flex flex-wrap gap-1">
      {!editing && <Link href={`/admin/campaigns/${id}`} className="btn btn-sm btn-line">تعديل</Link>}
      {(status === "active" || status === "scheduled") && <button className={b} disabled={f.busy} onClick={() => act(() => state("paused"), "الحملة اتوقفت، والأسعار رجعت لأصلها")}>إيقاف</button>}
      {(status === "paused" || status === "draft") && <button className={b} disabled={f.busy} onClick={() => act(() => state("published"), "الحملة اتنشرت")}>{status === "paused" ? "تشغيل" : "نشر"}</button>}
      <button className={b} disabled={f.busy} onClick={() => f.run(async () => { const c = await api<{ id: string }>(`/api/admin/campaigns/${id}/duplicate`, { method: "POST" }); toast("اتعملت نسخة مسودة للشهر اللي بعده"); router.push(`/admin/campaigns/${c.id}`); })}>انسخها للشهر الجاي</button>
      {status !== "draft" && <a className={b} href={`/deals/${slug}`} target="_blank">شوفها</a>}
      <button className={`${b} text-red`} disabled={f.busy} onClick={() => { if (confirm(`تحذف حملة "${name}"؟ المنتجات نفسها مش هتتأثر.`)) void act(() => api(`/api/admin/campaigns/${id}`, { method: "DELETE" }), "الحملة اتحذفت"); }}>حذف</button>
    </div>
  );
}
