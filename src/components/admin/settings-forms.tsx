"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { StoreSettings } from "@/server/settings";
import { api } from "@/lib/api";
import { toLatinDigits } from "@/lib/format";
import { Field, FormError, Submit, useForm } from "../form";
import { useToast } from "../toast";

const piasters = (s: string) => Math.round((parseFloat(toLatinDigits(s)) || 0) * 100);
export function StoreForm({ initial }: { initial: StoreSettings }) {
  const f = useForm(), toast = useToast(), router = useRouter(), [demo, setDemo] = useState(initial.demoMode), e = f.fields;
  return (
    <form noValidate className="grid gap-4 sm:grid-cols-2" onSubmit={f.submit(async (v) => { await api("/api/admin/settings", { method: "PUT", body: { ...v, demoMode: demo, freeShippingOver: piasters(v.freeShippingOver) } }); toast("إعدادات المتجر اتحفظت"); router.refresh(); })}>
      <label className="flex items-start gap-3 rounded-paper bg-wall p-4 sm:col-span-2"><input type="checkbox" checked={demo} onChange={(x) => setDemo(x.target.checked)} className="mt-1 size-5 accent-ink" /><span><b className="block">وضع التجربة</b><span className="text-[14px] text-ink-soft">بيظهر للعميل إن المنتجات للعرض بس، وبيمنع ظهور المتجر في جوجل. اقفله لما تستبدل المنتجات التجريبية وتبدأ البيع.</span></span></label>
      <Field label="اسم المتجر" error={e.storeName}><input name="storeName" defaultValue={initial.storeName} /></Field>
      <Field label="شحن مجاني للطلبات من (ج.م)" error={e.freeShippingOver} hint="اكتب 0 لو مش عايز شحن مجاني"><input name="freeShippingOver" inputMode="decimal" defaultValue={initial.freeShippingOver / 100} /></Field>
      <Field label="تليفون" optional error={e.phone}><input name="phone" dir="ltr" className="text-right" defaultValue={initial.phone} /></Field>
      <Field label="واتساب" optional error={e.whatsapp}><input name="whatsapp" dir="ltr" className="text-right" defaultValue={initial.whatsapp} /></Field>
      <Field label="البريد" optional error={e.email}><input name="email" dir="ltr" className="text-right" defaultValue={initial.email} /></Field>
      <Field label="مواعيد العمل" optional error={e.hours}><input name="hours" defaultValue={initial.hours} /></Field>
      <Field label="العنوان" optional error={e.address} className="sm:col-span-2"><input name="address" defaultValue={initial.address} /></Field>
      <Field label="رابط فيسبوك" optional error={e.facebook}><input name="facebook" dir="ltr" defaultValue={initial.facebook} placeholder="https://" /></Field>
      <Field label="رابط إنستجرام" optional error={e.instagram}><input name="instagram" dir="ltr" defaultValue={initial.instagram} placeholder="https://" /></Field>
      <Field label="رابط تيك توك" optional error={e.tiktok}><input name="tiktok" dir="ltr" defaultValue={initial.tiktok} placeholder="https://" /></Field>
      <div className="space-y-3 sm:col-span-2"><FormError>{f.error}</FormError><Submit busy={f.busy}>احفظ الإعدادات</Submit></div>
    </form>
  );
}
export function ShippingForm({ initial }: { initial: { governorate: string; fee: number; active: boolean }[] }) {
  const f = useForm(), toast = useToast(), [rows, setRows] = useState(initial.map((r) => ({ ...r, fee: String(r.fee / 100) }))), [all, setAll] = useState("");
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); void f.run(async () => { await api("/api/admin/shipping", { method: "PUT", body: { rates: rows.map((r) => ({ ...r, fee: piasters(r.fee) })) } }); toast("مصاريف الشحن اتحفظت"); }); }}>
      <div className="mb-4 flex flex-wrap items-end gap-2"><label className="text-[14px]">سعر موحد (ج.م) <input inputMode="decimal" value={all} onChange={(e) => setAll(e.target.value)} className="field mr-1 inline-block min-h-9 w-24 py-1" /></label><button type="button" className="btn btn-sm btn-line" disabled={!all} onClick={() => setRows(rows.map((r) => ({ ...r, fee: all })))}>طبقه على الكل</button></div>
      <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">{rows.map((r, i) => <li key={r.governorate} className="flex items-center gap-3 border-b border-line py-2"><label className="flex grow items-center gap-2.5"><input type="checkbox" checked={r.active} onChange={(e) => setRows(rows.map((x, k) => (k === i ? { ...x, active: e.target.checked } : x)))} className="size-4.5 accent-ink" />{r.governorate}</label><input inputMode="decimal" aria-label={`شحن ${r.governorate}`} disabled={!r.active} value={r.fee} onChange={(e) => setRows(rows.map((x, k) => (k === i ? { ...x, fee: e.target.value } : x)))} className="field min-h-9 w-20 py-1 text-center disabled:opacity-40" /></li>)}</ul>
      <div className="mt-5 space-y-3"><FormError>{f.error}</FormError><Submit busy={f.busy}>احفظ مصاريف الشحن</Submit></div>
    </form>
  );
}
export function PagesForm({ pages }: { pages: { slug: string; title: string; body: string }[] }) {
  const f = useForm(), toast = useToast(), [cur, setCur] = useState(pages[0]?.slug ?? ""), [data, setData] = useState(pages), p = data.find((x) => x.slug === cur);
  if (!p) return null;
  const set = (patch: Partial<typeof p>) => setData(data.map((x) => (x.slug === cur ? { ...x, ...patch } : x)));
  return (
    <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); void f.run(async () => { await api(`/api/admin/pages/${p.slug}`, { method: "PUT", body: { title: p.title, body: p.body } }); toast("الصفحة اتحفظت"); }); }}>
      <div className="flex flex-wrap gap-2">{data.map((x) => <button key={x.slug} type="button" aria-pressed={x.slug === cur} onClick={() => setCur(x.slug)} className={`btn btn-sm ${x.slug === cur ? "btn-ink" : "border-line"}`}>{x.title}</button>)}</div>
      <Field label="عنوان الصفحة" error={f.fields.title}><input value={p.title} onChange={(e) => set({ title: e.target.value })} /></Field>
      <Field label="المحتوى" error={f.fields.body} hint="سطر بيبدأ بـ # يبقى عنوان، وسطور بتبدأ بـ - تبقى نقاط. سيب سطر فاضي بين الفقرات."><textarea rows={16} value={p.body} onChange={(e) => set({ body: e.target.value })} className="leading-7" /></Field>
      <FormError>{f.error}</FormError><Submit busy={f.busy}>احفظ الصفحة</Submit>
    </form>
  );
}
