import { notFound } from "next/navigation";
import { flatten, getCategoryTree } from "@/server/catalog";
export default async function CategoryLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!flatten(await getCategoryTree()).some((c) => c.slug === slug)) notFound();
  return children;
}
