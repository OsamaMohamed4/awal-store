"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { api } from "@/lib/api";
import { formatPrice, toLatinDigits } from "@/lib/format";
import { discounted } from "@/lib/pricing";
import { Field, FormError, Submit, useForm } from "../form";
import { useToast } from "../toast";
import { ImagesField, type Img } from "./images-field";

export type VariantInput = { id?: string; sku: string; color: string; colorHex: string; size: string; price: string; stock: string };
export type ProductInput = { id?: string; name: string; nameEn: string; slug: string; description: string; categoryId: string; price: string; discount: string; status: "published" | "draft" | "unavailable"; featured: boolean; unit: string; specs: { label: string; value: string }[]; images: Img[]; variants: VariantInput[] };
const money = (s: string) => Math.round(parseFloat(toLatinDigits(s).replace(",", "")) * 100), int = (s: string) => parseInt(toLatinDigits(s), 10);
export const EMPTY_VARIANT: VariantInput = { sku: "", color: "", colorHex: "#1d1a5b", size: "", price: "", stock: "0" };

export function ProductForm({ initial, categories }: { initial: ProductInput; categories: { id: string; label: string }[] }) {
  const router = useRouter(), toast = useToast(), f = useForm(), [p, setP] = useState(initial);
  const set = <K extends keyof ProductInput>(k: K, v: ProductInput[K]) => setP((s) => ({ ...s, [k]: v }));
  const setV = (i: number, patch: Partial<VariantInput>) => set("variants", p.variants.map((v, x) => (x === i ? { ...v, ...patch } : v)));
  const colors = useMemo(() => [...new Set(p.variants.map((v) => v.color.trim()).filter(Boolean))], [p.variants]);
  const base = money(p.price) || 0, pct = int(p.discount) || 0;
  const [gen, setGen] = useState({ colors: "", sizes: "" });
  const generate = () => {
    const cs = gen.colors.split(/[،,]/).map((s) => s.trim()).filter(Boolean), ss = gen.sizes.split(/[،,]/).map((s) => s.trim()).filter(Boolean);
    const next = (cs.length ? cs : [""]).flatMap((c) => (ss.length ? ss : [""]).map((s) => p.variants.find((v) => v.color === c && v.size === s) ?? { ...EMPTY_VARIANT, color: c, size: s }));
    set("variants", next.slice(0, 80));
  };
  const save = () => f.run(async () => {
    const body = {
      name: p.name, nameEn: p.nameEn, slug: p.slug, description: p.description, categoryId: p.categoryId, basePrice: money(p.price), discountPercent: int(p.discount || "0"), status: p.status, featured: p.featured, unit: p.unit,
      specs: p.specs.filter((s) => s.label.trim() || s.value.trim()), images: p.images.map((i) => ({ url: i.url, color: i.color && colors.includes(i.color) ? i.color : null })),
      variants: p.variants.map((v) => ({ id: v.id, sku: v.sku, color: v.color.trim(), colorHex: v.color.trim() ? v.colorHex : "", size: v.size.trim(), price: v.price.trim() ? money(v.price) : null, stock: int(v.stock) })),
    };
    const r = await api<{ id: string }>(p.id ? `/api/admin/products/${p.id}` : "/api/admin/products", { method: p.id ? "PUT" : "POST", body });
    toast(p.id ? "التعديلات اتحفظت" : "المنتج اتضاف");
    if (p.id) router.refresh(); else router.replace(`/admin/products/${r.id}`);
  });
  const e = f.fields, h = "mb-4 text-[24px]";
  return (
    <form noValidate onSubmit={(ev) => { ev.preventDefault(); void save(); }} className="grid gap-6 *:min-w-0 xl:grid-cols-[1fr_330px] xl:items-start">
      <div className="space-y-6">
        <section className="panel grid gap-4 p-5 sm:grid-cols-2 sm:p-6"><h2 className="text-[24px] sm:col-span-2">بيانات المنتج</h2>
          <Field label="اسم المنتج" error={e.name}><input value={p.name} onChange={(x) => set("name", x.target.value)} /></Field>
          <Field label="الاسم بالإنجليزي" optional error={e.nameEn} hint="بيساعد في البحث وفي رابط المنتج"><input dir="ltr" value={p.nameEn} onChange={(x) => set("nameEn", x.target.value)} /></Field>
          <Field label="التصنيف" error={e.categoryId}><select value={p.categoryId} onChange={(x) => set("categoryId", x.target.value)}><option value="">اختار التصنيف</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></Field>
          <Field label="الوزن أو الحجم أو عدد القطع" optional error={e.unit}><input value={p.unit} onChange={(x) => set("unit", x.target.value)} placeholder="مثال: كيس 1 كجم" /></Field>
          <Field label="الوصف" optional error={e.description} className="sm:col-span-2"><textarea rows={4} value={p.description} onChange={(x) => set("description", x.target.value)} /></Field>
        </section>
        <section className="panel p-5 sm:p-6"><h2 className={h}>الصور</h2><ImagesField value={p.images} onChange={(v) => set("images", v)} colors={colors} error={e.images} /></section>
        <section className="panel p-5 sm:p-6"><h2 className="text-[24px]">الكميات والاختيارات</h2><p className="mb-4 text-[14px] text-ink-soft">لو المنتج مالوش ألوان أو مقاسات، سيب صف واحد واكتب الكمية. سعر الاختيار الفاضي معناه نفس سعر المنتج.</p>
          <details className="mb-4 rounded-paper bg-wall px-4 py-3"><summary className="font-semibold">ولد كل التركيبات مرة واحدة</summary><div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"><Field label="الألوان، بينهم فاصلة"><input value={gen.colors} onChange={(x) => setGen({ ...gen, colors: x.target.value })} placeholder="أسود، أبيض" /></Field><Field label="المقاسات أو الأحجام"><input value={gen.sizes} onChange={(x) => setGen({ ...gen, sizes: x.target.value })} placeholder="S، M، L، XL" /></Field><button type="button" onClick={generate} className="btn btn-line">ولد الصفوف</button></div></details>
          {e.variants && <p className="err mb-2">{e.variants}</p>}
          <div className="relative overflow-x-auto"><table className="w-full min-w-[600px] text-right"><thead><tr className="text-[13px] text-ink-soft">{["اللون", "المقاس أو الحجم", "الكمية", "سعر خاص (ج.م)", "الكود SKU", ""].map((t, i) => <th key={i} scope="col" className="px-1 pb-2 font-medium">{t}</th>)}</tr></thead>
            <tbody>{p.variants.map((v, i) => { const er = (k: string) => e[`variants.${i}.${k}`]; return <tr key={v.id ?? i} className="align-top">
              <td className="p-1"><div className="flex gap-1"><input type="color" aria-label="درجة اللون" value={v.colorHex || "#1d1a5b"} disabled={!v.color} onChange={(x) => setV(i, { colorHex: x.target.value })} className="h-11 w-11 shrink-0 rounded-ctl border-2 border-line bg-white p-1 disabled:opacity-30" /><input aria-label="اسم اللون" value={v.color} onChange={(x) => setV(i, { color: x.target.value })} className="field" /></div></td>
              <td className="p-1"><input aria-label="المقاس" value={v.size} onChange={(x) => setV(i, { size: x.target.value })} className="field" aria-invalid={!!er("size")} />{er("size") && <p className="err">{er("size")}</p>}</td>
              <td className="p-1"><input aria-label="الكمية" inputMode="numeric" value={v.stock} onChange={(x) => setV(i, { stock: x.target.value })} className="field w-24" aria-invalid={!!er("stock")} />{er("stock") && <p className="err">{er("stock")}</p>}</td>
              <td className="p-1"><input aria-label="سعر خاص" inputMode="decimal" value={v.price} onChange={(x) => setV(i, { price: x.target.value })} placeholder={p.price || "نفس السعر"} className="field w-28" aria-invalid={!!er("price")} />{er("price") && <p className="err">{er("price")}</p>}</td>
              <td className="p-1"><input aria-label="كود المنتج" dir="ltr" value={v.sku} onChange={(x) => setV(i, { sku: x.target.value })} placeholder="تلقائي" className="field" aria-invalid={!!er("sku")} />{er("sku") && <p className="err">{er("sku")}</p>}</td>
              <td className="p-1"><button type="button" disabled={p.variants.length === 1} onClick={() => set("variants", p.variants.filter((_, x) => x !== i))} aria-label="شيل الاختيار" className="grid size-11 place-items-center text-red disabled:opacity-25"><X size={18} /></button></td></tr>; })}</tbody></table></div>
          <button type="button" onClick={() => set("variants", [...p.variants, { ...EMPTY_VARIANT }])} className="btn btn-sm btn-ghost mt-2"><Plus size={16} /> اختيار جديد</button>
        </section>
        <section className="panel p-5 sm:p-6"><h2 className={h}>المواصفات</h2><ul className="space-y-2">{p.specs.map((s, i) => <li key={i} className="flex gap-2"><input aria-label="اسم المواصفة" placeholder="مثال: الخامة" value={s.label} onChange={(x) => set("specs", p.specs.map((y, k) => (k === i ? { ...y, label: x.target.value } : y)))} className="field w-2/5" aria-invalid={!!e[`specs.${i}.label`]} /><input aria-label="القيمة" placeholder="مثال: قطن 100%" value={s.value} onChange={(x) => set("specs", p.specs.map((y, k) => (k === i ? { ...y, value: x.target.value } : y)))} className="field" aria-invalid={!!e[`specs.${i}.value`]} /><button type="button" onClick={() => set("specs", p.specs.filter((_, k) => k !== i))} aria-label="شيل المواصفة" className="grid size-11 shrink-0 place-items-center text-red"><X size={18} /></button></li>)}</ul><button type="button" onClick={() => set("specs", [...p.specs, { label: "", value: "" }])} className="btn btn-sm btn-ghost mt-2"><Plus size={16} /> مواصفة جديدة</button></section>
      </div>
      <aside className="space-y-6 xl:sticky xl:top-6">
        <section className="panel space-y-4 p-5"><h2 className="text-[24px]">السعر</h2>
          <Field label="السعر قبل الخصم (ج.م)" error={e.basePrice}><input inputMode="decimal" value={p.price} onChange={(x) => set("price", x.target.value)} /></Field>
          <Field label="خصم ثابت %" error={e.discountPercent} hint="منفصل عن الحملات. لو المنتج في حملة، العميل بياخد الخصم الأعلى."><input inputMode="numeric" value={p.discount} onChange={(x) => set("discount", x.target.value)} /></Field>
          {base > 0 && <p className="rounded-paper bg-wall px-3 py-2 text-[14px]">السعر للعميل: <b>{formatPrice(discounted(base, pct))}</b></p>}
        </section>
        <section className="panel space-y-4 p-5"><h2 className="text-[24px]">النشر</h2>
          <Field label="حالة المنتج" error={e.status}><select value={p.status} onChange={(x) => set("status", x.target.value as ProductInput["status"])}><option value="published">منشور: ظاهر وقابل للشراء</option><option value="draft">مسودة: مش ظاهر</option><option value="unavailable">غير متاح: ظاهر ومش للشراء</option></select></Field>
          <label className="flex items-center gap-2.5 font-medium"><input type="checkbox" checked={p.featured} onChange={(x) => set("featured", x.target.checked)} className="size-5 accent-ink" /> يظهر في المنتجات المميزة</label>
          <Field label="رابط المنتج" optional error={e.slug} hint="بيتعمل لوحده من الاسم الإنجليزي"><input dir="ltr" value={p.slug} onChange={(x) => set("slug", x.target.value)} placeholder="cotton-shirt" /></Field>
        </section>
        <FormError>{f.error}</FormError>
        <div className="flex gap-2"><Submit busy={f.busy} className="grow">{p.id ? "احفظ التعديلات" : "ضيف المنتج"}</Submit><Link href="/admin/products" className="btn btn-ghost">رجوع</Link></div>
      </aside>
    </form>
  );
}
