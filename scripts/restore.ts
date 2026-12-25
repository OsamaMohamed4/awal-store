/** يرجع نسخة احتياطية: فك ضغط الملف وشغل  npm run db:restore -- مسار-الفولدر  والمتجر واقف. البيانات الحالية بتتنقل على جنب مش بتتمسح. */
import "./env";
import { cpSync, existsSync, mkdirSync, renameSync } from "node:fs";
import { dirname, join } from "node:path";
import { databaseFile, uploadDir } from "../src/lib/config";
const from = process.argv[2];
if (!databaseFile || !from || !existsSync(join(from, "awel.db"))) { console.error("اكتب مسار الفولدر اللي فيه awel.db بعد فك الضغط: npm run db:restore -- ./awel-backup"); process.exit(1); }
const stamp = `before-restore-${Date.now()}`;
for (const s of ["-wal", "-shm", ""]) if (existsSync(databaseFile + s)) renameSync(databaseFile + s, `${databaseFile}.${stamp}${s}`);
mkdirSync(dirname(databaseFile), { recursive: true });
cpSync(join(from, "awel.db"), databaseFile);
if (existsSync(join(from, "uploads"))) cpSync(join(from, "uploads"), uploadDir, { recursive: true });
console.log(`- النسخة رجعت. البيانات القديمة محفوظة في ${databaseFile}.${stamp}`);
