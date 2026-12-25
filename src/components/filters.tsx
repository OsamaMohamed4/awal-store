"use client";
import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";

type Facets = { colors: { name: string; hex: string }[]; sizes: string[] };
const SORTS = [["", "الترتيب المقترح"], ["discount", "الأعلى خصم"], ["price-asc", "السعر من الأقل"], ["price-desc", "السعر من الأعلى"], ["newest", "الأحدث"]];

export function Filters({ facets, total, showDeals = true }: { facets: Facets; total: number; showDeals?: boolean }) {
  const router = useRouter(), path = usePathname(), sp = useSearchParams();
  const [pending, start] = useTransition(), [open, setOpen] = useState(false);
  const go = (edit: (p: URLSearchParams) => void) => { const p = new URLSearchParams(sp); edit(p); p.delete("page"); start(() => router.push(`${path}${p.size ? `?${p}` : ""}`, { scroll: false })); };
  const set = (k: string, v: string) => go((p) => (v ? p.set(k, v) : p.delete(k)));
  const list = (k: string) => (sp.get(k) ?? "").split("|").filter(Boolean);
  const toggle = (k: string, v: string) => { const l = list(k); set(k, (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]).join("|")); };
  const active = ["min", "max", "deals", "stock", "colors", "sizes"].filter((k) => sp.get(k)).length;
  return (
    <div className="mb-6 border-y border-line py-3" aria-busy={pending}>
      <div className="flex flex-wrap items-center gap-2.5">
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={`btn btn-sm ${active ? "btn-ink" : "btn-line"}`}><SlidersHorizontal size={16} /> فلترة{active ? ` (${active})` : ""}</button>
        {showDeals && <label className="btn btn-sm btn-ghost"><input type="checkbox" className="size-4 accent-ink" checked={sp.get("deals") === "1"} onChange={(e) => set("deals", e.target.checked ? "1" : "")} /> عليه خصم بس</label>}
        <label className="btn btn-sm btn-ghost"><input type="checkbox" className="size-4 accent-ink" checked={sp.get("stock") === "1"} onChange={(e) => set("stock", e.target.checked ? "1" : "")} /> المتاح بس</label>
        <p className="text-[14px] text-ink-soft" role="status">{pending ? "بيحمل..." : `${total} منتج`}</p>
        <label className="mr-auto flex items-center gap-2 text-[14px]"><span className="max-sm:sr-only">الترتيب</span><select className="field min-h-9 w-auto py-1 text-[14px]" value={sp.get("sort") ?? ""} onChange={(e) => set("sort", e.target.value)}>{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      </div>
      {open && (
        <div className="mt-4 grid gap-6 rounded-paper bg-wall p-5 sm:grid-cols-2 lg:grid-cols-3">
          <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); go((p) => { for (const k of ["min", "max"]) { const v = String(f.get(k) ?? "").replace(/\D/g, ""); if (v) p.set(k, v); else p.delete(k); } }); }}>
            <p className="label">السعر بالجنيه</p>
            <div className="flex items-center gap-2"><input name="min" inputMode="numeric" defaultValue={sp.get("min") ?? ""} placeholder="من" aria-label="أقل سعر" className="field" /><input name="max" inputMode="numeric" defaultValue={sp.get("max") ?? ""} placeholder="لـ" aria-label="أعلى سعر" className="field" /><button className="btn btn-sm btn-ink min-h-11">طبق</button></div>
          </form>
          {facets.sizes.length > 0 && <fieldset><legend className="label">المقاس أو الحجم</legend><div className="flex flex-wrap gap-1.5">{facets.sizes.map((s) => <button key={s} type="button" aria-pressed={list("sizes").includes(s)} onClick={() => toggle("sizes", s)} className={`btn btn-sm min-w-11 border ${list("sizes").includes(s) ? "btn-ink" : "border-line bg-white hover:border-ink"}`}>{s}</button>)}</div></fieldset>}
          {facets.colors.length > 0 && <fieldset><legend className="label">اللون</legend><div className="flex flex-wrap gap-1.5">{facets.colors.map((c) => <button key={c.name} type="button" aria-pressed={list("colors").includes(c.name)} onClick={() => toggle("colors", c.name)} className={`btn btn-sm border ${list("colors").includes(c.name) ? "btn-ink" : "border-line bg-white hover:border-ink"}`}><span className="size-4 rounded-full border border-ink/30" style={{ background: c.hex }} />{c.name}</button>)}</div></fieldset>}
          {active > 0 && <button type="button" onClick={() => start(() => router.push(sp.get("q") ? `${path}?q=${encodeURIComponent(sp.get("q")!)}` : path, { scroll: false }))} className="btn btn-sm btn-ghost w-fit"><X size={16} /> امسح الفلاتر</button>}
        </div>
      )}
    </div>
  );
}
