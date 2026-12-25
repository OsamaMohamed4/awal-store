import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { databaseFile, databaseUrl } from "../lib/config";
import * as schema from "./schema";

if (databaseFile) mkdirSync(dirname(databaseFile), { recursive: true });

const globalDb = globalThis as unknown as { __awelClient?: ReturnType<typeof createClient> };
export const client = (globalDb.__awelClient ??= createClient({ url: databaseUrl, authToken: process.env.DATABASE_AUTH_TOKEN || undefined, timeout: 5000 }));
export const db = drizzle(client, { schema });
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type DbOrTx = typeof db | Tx;
export * from "./schema";
