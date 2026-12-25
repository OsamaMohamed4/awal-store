import "./env";
import { migrate } from "drizzle-orm/libsql/migrator";
import { client, db } from "../src/db";
import { databaseFile } from "../src/lib/config";
async function main() {
  if (databaseFile) await client.execute("PRAGMA journal_mode = WAL");
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("- قاعدة البيانات جاهزة");
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
