/** يمسح قاعدة البيانات المحلية ويرجع البيانات التجريبية. مابيشتغلش على قاعدة بيانات بعيدة. وقف المتجر قبل ما تشغله. */
import "./env";
import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { databaseFile, onRailway } from "../src/lib/config";
if (!databaseFile || onRailway) { console.error("المسح مسموح لقاعدة البيانات المحلية بس."); process.exit(1); }
if (!process.argv.includes("--yes")) { console.error("ده هيمسح كل المنتجات والطلبات والعملاء. لو متأكد: npm run db:reset -- --yes"); process.exit(1); }
try { for (const s of ["", "-wal", "-shm"]) rmSync(databaseFile + s, { force: true }); }
catch { console.error("ملف قاعدة البيانات مستخدم. وقف المتجر (Ctrl+C) وجرب تاني."); process.exit(1); }
process.exit(spawnSync(process.execPath, ["--import", "tsx", "scripts/setup.ts"], { stdio: "inherit" }).status ?? 1);
