import type { Metadata } from "next";
import { Listing, type Params } from "@/components/listing";
import { Crumbs } from "@/components/ui";
export const metadata: Metadata = { title: "كل المنتجات" };
export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  return <div className="wrap"><Crumbs items={[{ label: "كل المنتجات" }]} /><h1 className="mb-6 text-[44px]">كل المنتجات</h1><Listing base={{}} sp={await searchParams} path="/products" /></div>;
}
