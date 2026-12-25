import { cartQtySchema } from "@/lib/validation";
import { setQty } from "@/server/basket";
import { route } from "@/server/http";
type P = { id: string };
export const PATCH = route<typeof cartQtySchema, P>({ body: cartQtySchema }, ({ params, body }) => setQty(params.id, body.qty));
export const DELETE = route<undefined, P>({}, ({ params }) => setQty(params.id, 0));
