import { categorySchema } from "@/lib/validation";
import { saveCategory } from "@/server/admin";
import { route } from "@/server/http";
export const POST = route({ auth: "admin", body: categorySchema }, ({ body }) => saveCategory(body));
