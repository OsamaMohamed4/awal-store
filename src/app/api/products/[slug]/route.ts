import { getProduct } from "@/server/catalog";
import { AppError, route } from "@/server/http";
export const GET = route<undefined, { slug: string }>({}, async ({ params }) => {
  const p = await getProduct(params.slug);
  if (!p) throw new AppError("المنتج مش موجود", 404);
  const { searchText: _s, ...rest } = p;
  return rest;
});
