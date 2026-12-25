"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ExternalLink, Pencil, Trash2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { useToast } from "../toast";

type Row = { id: string; slug: string; name: string; status: "published" | "draft" | "unavailable"; featured: boolean; basePrice: number; discountPercent: number; category: string; stock: number; variants: number; image: string | null; isDemo: boolean };
export const PRODUCT_STATUS = { published: "منشور", draft: "مسودة", unavailable: "غير متاح" } as const;
export function ProductRow({ p }: { p: Row }) {
  const router = useRouter(), toast = useToast(), [busy, setBusy] = useState(false);
  const act = async (fn: () => Promise<unknown>, ok: string) => { setBusy(true); try { await fn(); toast(ok); router.refresh(); } catch (e) { toast((e as ApiError).message, { kind: "error" }); } setBusy(false); };
  return (
    <tr className={`border-t border-line ${busy ? "opacity-50" : ""}`}>
      <td className="p-3"><Link href={`/admin/products/${p.id}`} className="flex items-center gap-3"><span className="relative size-14 shrink-0 rounded-paper bg-wall">{p.image && <Image src={p.image} alt="" fill sizes="56px" className="object-contain" />}</span><span className="leading-6 font-semibold hover:underline">{p.name}<span className="block text-[13px] font-normal text-ink-soft">{p.category}{p.isDemo && "، تجريبي"}</span></span></Link></td>
      <td className="p-3 whitespace-nowrap"><b>{formatPrice(p.basePrice)}</b>{p.discountPercent > 0 && <span className="block text-[13px] text-red">خصم ثابت {p.discountPercent}%</span>}</td>
      <td className="p-3 whitespace-nowrap"><b className={Number(p.stock) <= 5 ? "text-red" : ""}>{p.stock}</b>{p.variants > 1 && <span className="block text-[13px] text-ink-soft">{p.variants} اختيار</span>}</td>
      <td className="p-3"><select aria-label={`حالة ${p.name}`} disabled={busy} value={p.status} onChange={(e) => act(() => api(`/api/admin/products/${p.id}`, { method: "PATCH", body: { status: e.target.value } }), "حالة المنتج اتغيرت")} className="field min-h-9 w-32 py-1 text-[14px]">{Object.entries(PRODUCT_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></td>
      <td className="p-3 text-center"><input type="checkbox" aria-label={`${p.name} مميز`} checked={p.featured} disabled={busy} onChange={(e) => act(() => api(`/api/admin/products/${p.id}`, { method: "PATCH", body: { featured: e.target.checked } }), e.target.checked ? "ظهر في المنتجات المميزة" : "اتشال من المميزة")} className="size-5 accent-ink" /></td>
      <td className="p-3"><div className="flex justify-end">
        <Link href={`/admin/products/${p.id}`} aria-label={`تعديل ${p.name}`} title="تعديل" className="grid size-10 place-items-center rounded-ctl hover:bg-wall"><Pencil size={18} /></Link>
        {p.status !== "draft" && <a href={`/p/${p.slug}`} target="_blank" aria-label={`شوف ${p.name} في المتجر`} title="شوفه في المتجر" className="grid size-10 place-items-center rounded-ctl hover:bg-wall"><ExternalLink size={18} /></a>}
        <button type="button" disabled={busy} aria-label={`حذف ${p.name}`} title="حذف" className="grid size-10 place-items-center rounded-ctl text-red hover:bg-red/10" onClick={() => { if (confirm(`تحذف "${p.name}" نهائيًا؟ الطلبات القديمة هتفضل محتفظة ببياناته.`)) void act(() => api(`/api/admin/products/${p.id}`, { method: "DELETE" }), "المنتج اتحذف"); }}><Trash2 size={18} /></button>
      </div></td>
    </tr>
  );
}
