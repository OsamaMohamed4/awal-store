/** تجهيز قبل كل تشغيل: يطبق الـ migrations، ويضيف الكتالوج التجريبي أول مرة بس. تشغيله تاني مابيأثرش على البيانات. */
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync } from "node:fs";
import { databaseFile, isProduction, onRailway } from "../src/lib/config";

if (onRailway && databaseFile && !process.env.RAILWAY_VOLUME_MOUNT_PATH) {
  console.error("مفيش Volume متوصل بالخدمة، والبيانات هتضيع مع كل نشر. ضيف Volume على /data من Railway وانشر تاني.");
  process.exit(1);
}
if (!isProduction && !existsSync(".env")) { copyFileSync(".env.example", ".env"); console.log("- اتعمل ملف .env من .env.example"); }
for (const f of ["migrate", "seed"]) {
  const r = spawnSync(process.execPath, ["--import", "tsx", `scripts/${f}.ts`], { stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status ?? 1);
}
if (!isProduction) console.log("تمام. شغل المتجر بـ npm run dev وافتح http://localhost:3000");
