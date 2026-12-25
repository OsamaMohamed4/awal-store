import { sql } from "drizzle-orm";
import { db } from "@/db";
/** بيتنادى من الاستضافة عشان تتأكد إن المتجر وقاعدة البيانات شغالين قبل ما تحول الزوار عليه */
export async function GET() {
  try { await db.run(sql`select 1 from products limit 1`); return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } }); }
  catch (e) { console.error("[health]", e); return Response.json({ ok: false }, { status: 503 }); }
}
