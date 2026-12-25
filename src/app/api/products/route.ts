import { listProducts, SORTS, type Sort } from "@/server/catalog";
import { route } from "@/server/http";
export const GET = route({}, async ({ req }) => {
  const s = req.nextUrl.searchParams, sort = s.get("sort") ?? "";
  return listProducts({ q: s.get("q")?.slice(0, 80) || undefined, deals: s.get("deals") === "1", sort: sort in SORTS ? (sort as Sort) : undefined, page: Number(s.get("page")) || 1, perPage: Math.min(48, Number(s.get("perPage")) || 24) });
});
