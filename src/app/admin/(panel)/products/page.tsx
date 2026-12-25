import type { Metadata } from "next";
import Link from "next/link";
import { ProductRow } from "@/components/admin/product-row";
import { PageHead } from "@/components/admin/shell";
import { Pager } from "@/components/ui";
import { adminProducts } from "@/server/admin";
import { requireAdmin } from "@/server/auth";
import { getCategories } from "@/server/catalog";
export const metadata: Metadata = { title: "المنتجات" };
type SP = { q?: string; status?: string; category?: string; page?: string };
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin();
  const sp = await searchParams, cats = await getCategories(), ids = sp.category ? [sp.category] : undefined;
  if (ids) for (let i = 0; i < ids.length; i++) ids.push(...cats.filter((c) => c.parentId === ids[i]).map((c) => c.id));
  const res = await adminProducts({ q: sp.q, status: sp.status, categoryIds: ids, page: Number(sp.page) || 1 });
  const href = (p: number) => `/admin/products?${new URLSearchParams({ ...(sp.q && { q: sp.q }), ...(sp.status && { status: sp.status }), ...(sp.category && { category: sp.category }), page: String(p) })}`;
  return (
    <>
      <PageHead title="المنتجات" text={`${res.total} منتج`}><Link href="/admin/products/new" className="btn btn-ink">منتج جديد</Link></PageHead>
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="ابحث بالاسم أو الكود" aria-label="بحث في المنتجات" className="field w-full sm:w-72" />
        <select name="category" defaultValue={sp.category ?? ""} aria-label="القسم" className="field w-auto"><option value="">كل الأقسام</option>{cats.filter((c) => !c.parentId).map((d) => [<option key={d.id} value={d.id}>{d.name}</option>, ...cats.filter((c) => c.parentId === d.id).map((c) => <option key={c.id} value={c.id}>- {c.name}</option>)])}</select>
        <select name="status" defaultValue={sp.status ?? ""} aria-label="الحالة" className="field w-auto"><option value="">كل الحالات</option><option value="published">منشور</option><option value="draft">مسودة</option><option value="unavailable">غير متاح</option><option value="out">خلصان من المخزون</option></select>
        <button className="btn btn-line">بحث</button>{(sp.q || sp.status || sp.category) && <Link href="/admin/products" className="btn btn-ghost">امسح</Link>}
      </form>
      <div className="panel relative overflow-x-auto">{res.items.length ? <table className="w-full min-w-[820px] text-right"><thead><tr className="text-[13.5px] text-ink-soft">{["المنتج", "السعر", "الكمية", "الحالة", "مميز", ""].map((h, i) => <th key={i} scope="col" className={`p-3 font-medium ${h === "مميز" ? "text-center" : ""}`}>{h || <span className="sr-only">إجراءات</span>}</th>)}</tr></thead><tbody>{res.items.map((p) => <ProductRow key={p.id} p={p} />)}</tbody></table> : <p className="p-10 text-center text-ink-soft">مفيش منتجات بالبحث ده. <Link href="/admin/products" className="underline">امسح البحث</Link></p>}</div>
      <Pager page={res.page} pages={res.pages} href={href} />
    </>
  );
}
