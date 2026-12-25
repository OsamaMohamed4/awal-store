import { z } from "zod";
import { AppError, route } from "@/server/http";
import { canView, changeStatus, getOrder } from "@/server/orders";
const body = z.object({ key: z.string().max(64).optional() });
export const POST = route<typeof body, { number: string }>({ body }, async ({ params, body, user }) => {
  const o = await getOrder(params.number);
  if (!o || !canView(o, user, body.key)) throw new AppError("الطلب مش موجود", 404);
  await changeStatus(o.id, "cancelled", "العميل ألغى الطلب", ["pending"]);
  return true;
});
