import Link from "next/link";
import { getFacets, listProducts, SORTS, type ListFilters, type Sort } from "@/server/catalog";
import { Filters } from "./filters";
import { ProductGrid } from "./product-card";
import { Empty, Pager } from "./ui";

export type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const pounds = (v: string) => { const n = parseInt(v, 10); return n > 0 && n < 1e6 ? n * 100 : undefined; };

export async function Listing({ base, sp, path, emptyTitle = "مفيش منتجات بالمواصفات دي", emptyText = "امسح الفلاتر أو جرب قسم تاني.", showDeals }: { base: ListFilters; sp: Params; path: string; emptyTitle?: string; emptyText?: string; showDeals?: boolean }) {
  const sort = one(sp.sort), split = (k: string) => one(sp[k]).split("|").filter(Boolean).slice(0, 20);
  const [res, facets] = await Promise.all([
    listProducts({ ...base, min: pounds(one(sp.min)), max: pounds(one(sp.max)), deals: base.deals || one(sp.deals) === "1", inStock: one(sp.stock) === "1", colors: split("colors"), sizes: split("sizes"), sort: sort in SORTS ? (sort as Sort) : base.sort, page: parseInt(one(sp.page), 10) || 1 }),
    getFacets(base.categoryIds, base.q),
  ]);
  const href = (p: number) => { const u = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (v && k !== "page" ? [[k, one(v)]] : []))); if (p > 1) u.set("page", String(p)); return `${path}${u.size ? `?${u}` : ""}`; };
  return (
    <>
      <Filters facets={facets} total={res.total} showDeals={showDeals} />
      {res.items.length ? <ProductGrid items={res.items} priority={4} /> : <Empty title={emptyTitle} text={emptyText}><Link href={path} className="btn btn-ink">امسح الفلاتر</Link><Link href="/deals" className="btn btn-line">عروض الشهر</Link></Empty>}
      <Pager page={res.page} pages={res.pages} href={href} />
    </>
  );
}
