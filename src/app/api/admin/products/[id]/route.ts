import { eq } from "drizzle-orm";
import { db, products } from "@/db";
import { productPatchSchema, productSchema } from "@/lib/validation";
import { saveProduct } from "@/server/admin";
import { AppError, route } from "@/server/http";
type P = { id: string };
export const PUT = route<typeof productSchema, P>({ auth: "admin", body: productSchema }, ({ params, body }) => saveProduct(body, params.id));
export const PATCH = route<typeof productPatchSchema, P>({ auth: "admin", body: productPatchSchema }, async ({ params, body }) => {
  if (!(await db.update(products).set(body).where(eq(products.id, params.id)).returning({ id: products.id })).length) throw new AppError("المنتج مش موجود", 404);
  return true;
});
export const DELETE = route<undefined, P>({ auth: "admin" }, async ({ params }) => {
  if (!(await db.delete(products).where(eq(products.id, params.id)).returning({ id: products.id })).length) throw new AppError("المنتج مش موجود", 404);
  return true;
});
