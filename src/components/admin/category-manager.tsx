"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { LoaderCircle, Pencil, Plus, Trash2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { Field, FormError, Submit, useForm } from "../form";
import { useToast } from "../toast";
import { uploadImage } from "./images-field";

export type Cat = { id: string; parentId: string | null; slug: string; name: string; nameEn: string; description: string; image: string | null; color: string; sort: number; active: boolean; products: number };
const TINTS = ["#FFC9D4", "#FFE08A", "#BFE3FF", "#D9CCFF", "#B9EBD3", "#FFD0B0", "#E9ECF5"];
export function CategoryManager({ cats }: { cats: Cat[] }) {
  const dlg = useRef<HTMLDialogElement>(null), router = useRouter(), toast = useToast(), f = useForm(), [c, setC] = useState<Partial<Cat>>({}), [up, setUp] = useState(false);
  const open = (x: Partial<Cat>) => { setC(x); f.setError(""); f.setFields({}); dlg.current?.showModal(); };
  const set = (p: Partial<Cat>) => setC((s) => ({ ...s, ...p }));
  const depth = (id: string | null): number => { const p = cats.find((x) => x.id === id); return p ? 1 + depth(p.parentId) : 0; };
  const inside = (id: string | null, root?: string): boolean => !!root && !!id && (id === root || inside(cats.find((x) => x.id === id)?.parentId ?? null, root));
  const remove = (x: Cat) => { if (confirm(`تحذف "${x.name}"؟`)) void api(`/api/admin/categories/${x.id}`, { method: "DELETE" }).then(() => { toast("القسم اتحذف"); router.refresh(); }).catch((e: ApiError) => toast(e.message, { kind: "error" })); };
  const Row = ({ x }: { x: Cat }) => (
    <li>
      <div className={`flex items-center gap-3 border-t border-line py-2.5 ${x.active ? "" : "opacity-50"}`}>
        <span className="grow"><span className={x.parentId ? "" : "font-display text-[24px]"}>{x.name}</span> <span className="text-[13px] text-ink-soft">{x.products} منتج{!x.active && "، مخفي"}</span></span>
        {depth(x.id) < 3 && <button type="button" onClick={() => open({ parentId: x.id, color: "#E9ECF5", active: true, sort: cats.filter((y) => y.parentId === x.id).length })} className="btn btn-sm btn-ghost"><Plus size={15} /> <span className="max-sm:sr-only">تصنيف فرعي</span></button>}
        <button type="button" onClick={() => open(x)} aria-label={`تعديل ${x.name}`} className="grid size-10 place-items-center rounded-ctl hover:bg-wall"><Pencil size={17} /></button>
        <button type="button" onClick={() => remove(x)} aria-label={`حذف ${x.name}`} className="grid size-10 place-items-center rounded-ctl text-red hover:bg-red/10"><Trash2 size={17} /></button>
      </div>
      {cats.some((y) => y.parentId === x.id) && <ul className="mr-3 border-r-2 border-line pr-4">{cats.filter((y) => y.parentId === x.id).map((y) => <Row key={y.id} x={y} />)}</ul>}
    </li>
  );
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-[34px]">الأقسام</h1><p className="text-ink-soft">الترتيب هنا هو نفس ترتيب القايمة في المتجر.</p></div><button type="button" className="btn btn-ink" onClick={() => open({ parentId: null, color: TINTS[cats.length % TINTS.length], active: true, sort: cats.filter((x) => !x.parentId).length })}>قسم رئيسي جديد</button></div>
      <div className="grid gap-5 xl:grid-cols-2">
        {cats.filter((x) => !x.parentId).map((d) => <section key={d.id} className="panel overflow-hidden"><div className="relative h-28" style={{ background: d.color }}>{d.image && <Image src={d.image} alt="" fill sizes="600px" className="object-contain object-left p-2" />}</div><ul className="px-5 pb-3"><Row x={d} /></ul></section>)}
      </div>
      <dialog ref={dlg} className="m-auto w-[min(94vw,560px)] rounded-paper p-0 text-ink backdrop:bg-ink/60" aria-label="بيانات القسم">
        <form noValidate className="grid gap-4 p-6 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void f.run(async () => {
          await api(c.id ? `/api/admin/categories/${c.id}` : "/api/admin/categories", { method: c.id ? "PUT" : "POST", body: { name: c.name ?? "", nameEn: c.nameEn ?? "", slug: c.slug ?? "", description: c.description ?? "", parentId: c.parentId ?? null, image: c.image ?? null, color: c.color ?? "#E9ECF5", sort: Number(c.sort) || 0, active: c.active ?? true } });
          dlg.current?.close(); toast(c.id ? "القسم اتعدل" : "القسم اتضاف"); router.refresh();
        }); }}>
          <h2 className="text-[28px] sm:col-span-2">{c.id ? "تعديل القسم" : c.parentId ? "تصنيف فرعي جديد" : "قسم رئيسي جديد"}</h2>
          <Field label="الاسم" error={f.fields.name}><input value={c.name ?? ""} onChange={(e) => set({ name: e.target.value })} /></Field>
          <Field label="الاسم بالإنجليزي" optional error={f.fields.nameEn}><input dir="ltr" value={c.nameEn ?? ""} onChange={(e) => set({ nameEn: e.target.value })} /></Field>
          <Field label="جوه قسم" error={f.fields.parentId}><select value={c.parentId ?? ""} onChange={(e) => set({ parentId: e.target.value || null })}><option value="">قسم رئيسي</option>{cats.filter((x) => depth(x.id) < 3 && !inside(x.id, c.id)).map((x) => <option key={x.id} value={x.id}>{"- ".repeat(depth(x.id) - 1)}{x.name}</option>)}</select></Field>
          <Field label="الرابط" optional error={f.fields.slug}><input dir="ltr" value={c.slug ?? ""} onChange={(e) => set({ slug: e.target.value })} /></Field>
          <Field label="وصف قصير" optional error={f.fields.description} className="sm:col-span-2"><input value={c.description ?? ""} onChange={(e) => set({ description: e.target.value })} /></Field>
          <Field label="الترتيب" error={f.fields.sort}><input type="number" min={0} value={c.sort ?? 0} onChange={(e) => set({ sort: Number(e.target.value) })} /></Field>
          <label className="flex items-center gap-2.5 self-end pb-2.5 font-medium"><input type="checkbox" checked={c.active ?? true} onChange={(e) => set({ active: e.target.checked })} className="size-5 accent-ink" /> ظاهر في المتجر</label>
          {!c.parentId && <>
            <fieldset><legend className="label">لون القسم</legend><div className="flex flex-wrap gap-2">{TINTS.map((t) => <button key={t} type="button" aria-label={t} aria-pressed={c.color?.toUpperCase() === t} onClick={() => set({ color: t })} className={`size-9 rounded-paper border-2 ${c.color?.toUpperCase() === t ? "border-ink" : "border-line"}`} style={{ background: t }} />)}</div></fieldset>
            <div><p className="label">صورة القسم</p><div className="flex items-center gap-3">{c.image && <span className="relative size-16 rounded-paper bg-wall"><Image src={c.image} alt="" fill sizes="64px" className="object-contain" /></span>}<label className="btn btn-sm btn-line cursor-pointer">{up ? <LoaderCircle size={16} className="animate-spin" /> : c.image ? "غير الصورة" : "ارفع صورة"}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(e) => { const x = e.target.files?.[0]; if (!x) return; setUp(true); uploadImage(x).then((image) => set({ image })).catch((er: ApiError) => toast(er.message, { kind: "error" })).finally(() => setUp(false)); }} /></label></div></div></>}
          <div className="sm:col-span-2 empty:hidden"><FormError>{f.error}</FormError></div>
          <div className="flex gap-2 sm:col-span-2"><Submit busy={f.busy}>{c.id ? "احفظ التعديلات" : "ضيف القسم"}</Submit><button type="button" className="btn btn-ghost" onClick={() => dlg.current?.close()}>إلغاء</button></div>
        </form>
      </dialog>
    </>
  );
}
