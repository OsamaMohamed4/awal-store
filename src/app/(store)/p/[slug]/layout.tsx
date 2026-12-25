import { notFound } from "next/navigation";
import { getProduct } from "@/server/catalog";
/** الفحص هنا (قبل حد الـ loading) عشان المنتج اللي مش موجود يرجع 404 حقيقي لمحركات البحث */
export default async function ProductLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  if (!(await getProduct((await params).slug))) notFound();
  return children;
}
