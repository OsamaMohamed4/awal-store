import { cartAddSchema } from "@/lib/validation";
import { addToCart, getCart } from "@/server/basket";
import { route } from "@/server/http";
export const GET = route({}, () => getCart());
export const POST = route({ body: cartAddSchema }, ({ body }) => addToCart(body.variantId, body.qty));
