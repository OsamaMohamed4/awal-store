import { checkoutSchema } from "@/lib/validation";
import { route } from "@/server/http";
import { placeOrder } from "@/server/orders";
export const POST = route({ body: checkoutSchema, limit: { name: "order", max: 20, windowMs: 3600_000 } }, async ({ body, user }) => {
  const { order, redirectUrl } = await placeOrder(body, user?.id ?? null);
  return { number: order.number, url: redirectUrl ?? `/orders/${order.number}?k=${order.viewKey}&new=1` };
});
