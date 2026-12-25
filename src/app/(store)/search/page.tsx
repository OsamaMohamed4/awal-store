import type { Metadata } from "next";
import { Listing, type Params } from "@/components/listing";
import { Crumbs, Empty } from "@/components/ui";
export const metadata: Metadata = { title: "نتائج البحث", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams, q = String(sp.q ?? "").trim().slice(0, 80);
  return (
    <div className="wrap"><Crumbs items={[{ label: "البحث" }]} />
      {q ? <><h1 className="mb-6 text-[36px] sm:text-[44px]">نتائج &quot;{q}&quot;</h1><Listing base={{ q }} sp={sp} path={`/search`} emptyTitle={`مالقيناش "${q}"`} emptyText="راجع الكتابة، أو جرب كلمة واحدة زي: قميص، أرز، سماعات." /></>
        : <Empty page title="بتدور على إيه؟" text="اكتب اسم المنتج أو القسم في مربع البحث فوق." />}
    </div>
  );
}
