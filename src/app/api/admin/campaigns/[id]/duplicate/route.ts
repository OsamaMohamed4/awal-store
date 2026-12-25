import { duplicateCampaign } from "@/server/admin";
import { route } from "@/server/http";
export const POST = route<undefined, { id: string }>({ auth: "admin" }, ({ params }) => duplicateCampaign(params.id));
