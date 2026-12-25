import { eq } from "drizzle-orm";
import { campaigns, db } from "@/db";
import { campaignSchema, campaignStateSchema } from "@/lib/validation";
import { saveCampaign, setCampaignState } from "@/server/admin";
import { route } from "@/server/http";
type P = { id: string };
export const PUT = route<typeof campaignSchema, P>({ auth: "admin", body: campaignSchema }, ({ params, body }) => saveCampaign(body, params.id));
export const PATCH = route<typeof campaignStateSchema, P>({ auth: "admin", body: campaignStateSchema }, async ({ params, body }) => { await setCampaignState(params.id, body.state); return true; });
export const DELETE = route<undefined, P>({ auth: "admin" }, async ({ params }) => { await db.delete(campaigns).where(eq(campaigns.id, params.id)); return true; });
