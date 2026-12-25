import { storeSettingsSchema } from "@/lib/validation";
import { route } from "@/server/http";
import { saveSettings } from "@/server/settings";
export const PUT = route({ auth: "admin", body: storeSettingsSchema }, async ({ body }) => { await saveSettings(body); return true; });
