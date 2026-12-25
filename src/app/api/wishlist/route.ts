import { wishlistSchema } from "@/lib/validation";
import { getWishlist, setWishlist } from "@/server/basket";
import { route } from "@/server/http";
export const GET = route({}, () => getWishlist());
export const POST = route({ body: wishlistSchema }, ({ body }) => setWishlist(body.productId, body.saved));
