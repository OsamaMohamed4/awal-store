import { toDateInput } from "@/lib/dates";
import { backupFiles, zip } from "@/server/backup";
import { route } from "@/server/http";
/** POST مش GET عشان ماينفعش يتنادى من رابط، ولأن الملف فيه بيانات العملاء */
export const POST = route({ auth: "admin", limit: { name: "backup", max: 20, windowMs: 3600_000 } }, async () => {
  const it = zip(backupFiles())[Symbol.asyncIterator](), first = await it.next(); // نبدأ قبل الرد: لو في مشكلة ترجع كرسالة مش ملف ناقص
  const body = new ReadableStream<Uint8Array>({
    start(c) { if (first.value) c.enqueue(new Uint8Array(first.value)); },
    async pull(c) { const r = await it.next(); if (r.done) c.close(); else c.enqueue(new Uint8Array(r.value)); },
    async cancel() { await it.return?.(undefined); },
  });
  return new Response(body, { headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="awel-backup-${toDateInput(Date.now())}.zip"`, "Cache-Control": "no-store" } });
});
