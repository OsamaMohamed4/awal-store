import type { Metadata } from "next";
import { ProductForm } from "@/components/admin/product-form";
import { PageHead } from "@/components/admin/shell";
import { categoryOptions } from "@/server/admin-forms";
import { requireAdmin } from "@/server/auth";
export const metadata: Metadata = { title: "منتج جديد" };
export default async function Page() {
  await requireAdmin();
  return <><PageHead title="منتج جديد" /><ProductForm categories={await categoryOptions()} initial={{ name: "", nameEn: "", slug: "", description: "", categoryId: "", price: "", discount: "0", status: "draft", featured: false, unit: "", specs: [], images: [], variants: [{ sku: "", color: "", colorHex: "#1d1a5b", size: "", price: "", stock: "0" }] }} /></>;
}
