import { orderStatusSchema } from "@/lib/validation";
import { route } from "@/server/http";
import { changeStatus } from "@/server/orders";
export const PATCH = route<typeof orderStatusSchema, { id: string }>({ auth: "admin", body: orderStatusSchema }, async ({ params, body }) => { await changeStatus(params.id, body.status, body.note); return true; });
