import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/product-form";
import { PageHead } from "@/components/admin/shell";
import { categoryOptions, loadProductForm } from "@/server/admin-forms";
import { requireAdmin } from "@/server/auth";
export const metadata: Metadata = { title: "تعديل منتج" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const p = await loadProductForm((await params).id);
  if (!p) notFound();
  const { slugPath, ...initial } = p;
  return <><PageHead title={p.name}>{p.status !== "draft" && <a href={slugPath} target="_blank" className="btn btn-line">شوفه في المتجر</a>}</PageHead><ProductForm key={JSON.stringify(initial.variants.map((v) => v.id))} categories={await categoryOptions()} initial={initial} /></>;
}
