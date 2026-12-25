import { productSchema } from "@/lib/validation";
import { adminProducts, saveProduct } from "@/server/admin";
import { route } from "@/server/http";
export const GET = route({ auth: "admin" }, ({ req }) => { const s = req.nextUrl.searchParams; return adminProducts({ q: s.get("q")?.slice(0, 80) ?? "", page: Number(s.get("page")) || 1, perPage: Math.min(60, Number(s.get("perPage")) || 20) }); });
export const POST = route({ auth: "admin", body: productSchema }, ({ body }) => saveProduct(body));
