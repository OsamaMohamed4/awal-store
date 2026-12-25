import { categorySchema } from "@/lib/validation";
import { deleteCategory, saveCategory } from "@/server/admin";
import { route } from "@/server/http";
type P = { id: string };
export const PUT = route<typeof categorySchema, P>({ auth: "admin", body: categorySchema }, ({ params, body }) => saveCategory(body, params.id));
export const DELETE = route<undefined, P>({ auth: "admin" }, async ({ params }) => { await deleteCategory(params.id); return true; });
