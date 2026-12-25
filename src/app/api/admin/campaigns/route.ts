import { campaignSchema } from "@/lib/validation";
import { saveCampaign } from "@/server/admin";
import { route } from "@/server/http";
export const POST = route({ auth: "admin", body: campaignSchema }, ({ body }) => saveCampaign(body));
