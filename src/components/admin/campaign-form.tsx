"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Plus, X } from "lucide-react";
import { api } from "@/lib/api";
import { formatPrice, toLatinDigits } from "@/lib/format";
import { discounted } from "@/lib/pricing";
import { Field, FormError, Submit, useForm } from "../form";
import { useToast } from "../toast";

export type Pick = { id: string; name: string; image: string | null; basePrice: number; discountPercent: number; status: string };
export type CampaignInput = { id?: string; name: string; slug: string; headline: string; description: string; color: string; startDate: string; endDate: string; state: "draft" | "published" | "paused"; items: (Pick & { percent: string })[] };
/** ورق الشهور: كلها فاتحة كفاية عشان الحبر الكحلي يتقري عليها */
export const MONTH_COLORS = [["#7FE0C3", "نعناع"], ["#8FD3FF", "سما"], ["#FFA3B8", "وردي"], ["#B7E36A", "ليموني"], ["#FFD23F", "شمسي"], ["#FF9F7F", "مشمش"], ["#C4B1FF", "بنفسج"], ["#FFC46B", "برتقالي"], ["#A5E8E8", "بحر"], ["#E8C9A0", "رمل"]];

export function CampaignForm({ initial, categories }: { initial: CampaignInput; categories: { id: string; name: string }[] }) {
  const router = useRouter(), toast = useToast(), f = useForm(), [c, setC] = useState(initial), [q, setQ] = useState(""), [cat, setCat] = useState(""), [found, setFound] = useState<Pick[]>([]), [loading, setLoading] = useState(true), [bulk, setBulk] = useState("20");
  const set = (p: Partial<CampaignInput>) => setC((s) => ({ ...s, ...p })), pct = (s: string) => parseInt(toLatinDigits(s), 10);
  useEffect(() => {
    const a = new AbortController(); setLoading(true);
    const t = setTimeout(() => api<Pick[]>(`/api/admin/products/pick?q=${encodeURIComponent(q)}&category=${cat}`, { signal: a.signal }).then((r) => { setFound(r); setLoading(false); }).catch(() => {}), 200);
    return () => { clearTimeout(t); a.abort(); };
  }, [q, cat]);
  const has = new Set(c.items.map((i) => i.id)), avail = found.filter((p) => !has.has(p.id)), addAll = (ps: Pick[]) => set({ items: [...c.items, ...ps.map((p) => ({ ...p, percent: bulk || "20" }))] });
  const save = (state: CampaignInput["state"]) => f.run(async () => {
    const r = await api<{ id: string }>(c.id ? `/api/admin/campaigns/${c.id}` : "/api/admin/campaigns", { method: c.id ? "PUT" : "POST", body: { name: c.name, slug: c.slug, headline: c.headline, description: c.description, color: c.color, startDate: c.startDate, endDate: c.endDate, state, items: c.items.map((i) => ({ productId: i.id, discountPercent: pct(i.percent) })) } });
    set({ state }); toast(state === "published" ? "الحملة اتنشرت وهتشتغل في ميعادها" : "الحملة اتحفظت");
    if (c.id) router.refresh(); else router.replace(`/admin/campaigns/${r.id}`);
  });
  const e = f.fields;
  return (
    <form noValidate onSubmit={(ev) => { ev.preventDefault(); void save(c.state === "draft" ? "published" : c.state); }} className="space-y-6">
      <section className="panel grid gap-4 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
        <Field label="اسم الحملة" error={e.name} className="lg:col-span-2"><input value={c.name} onChange={(x) => set({ name: x.target.value })} placeholder="مثال: عروض يناير" /></Field>
        <Field label="أول يوم" error={e.startDate}><input type="date" value={c.startDate} onChange={(x) => set({ startDate: x.target.value })} /></Field>
        <Field label="آخر يوم" error={e.endDate} hint="لحد 11:59 بالليل بتوقيت القاهرة"><input type="date" value={c.endDate} onChange={(x) => set({ endDate: x.target.value })} /></Field>
        <Field label="جملة الحملة" optional error={e.headline} className="lg:col-span-2"><input value={c.headline} onChange={(x) => set({ headline: x.target.value })} placeholder="بتظهر تحت العنوان في الرئيسية" /></Field>
        <Field label="تفاصيل" optional error={e.description} className="lg:col-span-2"><input value={c.description} onChange={(x) => set({ description: x.target.value })} /></Field>
        <fieldset className="sm:col-span-2 lg:col-span-4"><legend className="label">لون ورقة الشهر <span className="font-normal text-ink-soft">(بيلون المتجر كله وقت الحملة)</span></legend><div className="flex flex-wrap gap-2">{MONTH_COLORS.map(([hex, n]) => <button key={hex} type="button" aria-pressed={c.color.toUpperCase() === hex} onClick={() => set({ color: hex })} className={`rounded-paper border-2 px-3 py-1.5 text-[14px] ${c.color.toUpperCase() === hex ? "border-ink font-bold" : "border-transparent"}`} style={{ background: hex }}>{n}</button>)}</div></fieldset>
      </section>
      <div className="grid gap-6 *:min-w-0 xl:grid-cols-[1fr_400px] xl:items-start">
        <section className="panel p-5 sm:p-6">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3"><h2 className="text-[24px]">منتجات الحملة ({c.items.length})</h2><div className="flex items-end gap-2"><label className="text-[14px]">خصم موحد % <input inputMode="numeric" value={bulk} onChange={(x) => setBulk(x.target.value)} className="field mr-1 inline-block min-h-9 w-16 py-1 text-center" /></label><button type="button" disabled={!c.items.length} onClick={() => set({ items: c.items.map((i) => ({ ...i, percent: bulk })) })} className="btn btn-sm btn-line">طبقه على الكل</button></div></div>
          {e.items && <p className="err mb-2">{e.items}</p>}
          {c.items.length ? <ul className="divide-y divide-line border-t border-line">{c.items.map((p, i) => { const n = pct(p.percent), er = e[`items.${i}.discountPercent`]; return (
            <li key={p.id} className="flex flex-wrap items-center gap-3 py-2.5"><span className="relative size-12 shrink-0 rounded-paper bg-wall">{p.image && <Image src={p.image} alt="" fill sizes="48px" className="object-contain" />}</span>
              <span className="min-w-40 grow leading-5">{p.name}{p.status !== "published" && <span className="block text-[13px] text-red">{p.status === "draft" ? "مسودة: مش هيظهر للعميل" : "غير متاح للشراء"}</span>}{p.discountPercent > n && <span className="block text-[13px] text-ink-soft">عليه خصم ثابت أعلى ({p.discountPercent}%) وهو اللي هيتطبق</span>}</span>
              <span className="text-left text-[14px]"><s className="strike-price text-ink-soft">{formatPrice(p.basePrice)}</s> <b className="block">{n > 0 && n <= 90 ? formatPrice(discounted(p.basePrice, Math.max(n, p.discountPercent))) : "-"}</b></span>
              <label className="flex items-center gap-1"><span className="sr-only">نسبة خصم {p.name}</span><input inputMode="numeric" value={p.percent} aria-invalid={!!er} onChange={(x) => set({ items: c.items.map((y) => (y.id === p.id ? { ...y, percent: x.target.value } : y)) })} className="field min-h-10 w-16 py-1 text-center font-bold" />%</label>
              <button type="button" onClick={() => set({ items: c.items.filter((y) => y.id !== p.id) })} aria-label={`شيل ${p.name} من الحملة`} className="grid size-9 place-items-center text-red"><X size={18} /></button>{er && <p className="err w-full">{er}</p>}</li>); })}</ul>
            : <p className="rounded-paper bg-wall p-6 text-center text-ink-soft">لسه مافيش منتجات. اختار من القايمة اللي جنب وحدد خصم كل منتج.</p>}
        </section>
        <section className="panel p-5 xl:sticky xl:top-6"><h2 className="mb-3 text-[24px]">ضيف منتجات</h2>
          <div className="flex gap-2"><input value={q} onChange={(x) => setQ(x.target.value)} placeholder="ابحث باسم المنتج" aria-label="بحث عن منتج" className="field" /><select value={cat} onChange={(x) => setCat(x.target.value)} aria-label="القسم" className="field w-32"><option value="">الكل</option>{categories.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
          {avail.length > 1 && <button type="button" onClick={() => addAll(avail)} className="btn btn-sm btn-ghost mt-2"><Plus size={15} /> ضيف كل الظاهرين ({avail.length})</button>}
          <ul className="mt-2 max-h-[460px] divide-y divide-line overflow-y-auto" aria-busy={loading}>{avail.map((p) => <li key={p.id}><button type="button" onClick={() => addAll([p])} className="flex w-full items-center gap-3 py-2 text-right hover:bg-wall"><span className="relative size-11 shrink-0 rounded-paper bg-wall">{p.image && <Image src={p.image} alt="" fill sizes="44px" className="object-contain" />}</span><span className="grow text-[14px] leading-5">{p.name}<span className="block text-ink-soft">{formatPrice(p.basePrice)}</span></span><Plus size={18} className="ml-2 shrink-0" /></button></li>)}{!loading && !avail.length && <li className="py-6 text-center text-ink-soft">{found.length ? "كل النتايج مضافة خلاص" : "مفيش منتجات بالاسم ده"}</li>}</ul>
        </section>
      </div>
      <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center gap-2 border-t-2 border-ink bg-wall/95 px-1 py-4"><div className="w-full empty:hidden"><FormError>{f.error}</FormError></div>
        <Submit busy={f.busy}>{c.state === "draft" ? "انشر الحملة" : "احفظ التعديلات"}</Submit>{c.state === "draft" && <button type="button" disabled={f.busy} onClick={() => save("draft")} className="btn btn-line">احفظ كمسودة</button>}<Link href="/admin/campaigns" className="btn btn-ghost">رجوع للحملات</Link></div>
    </form>
  );
}
