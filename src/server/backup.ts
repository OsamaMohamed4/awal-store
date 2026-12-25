import { randomUUID } from "node:crypto";
import { readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { crc32 } from "node:zlib";
import { client } from "@/db";
import { databaseFile } from "@/lib/config";
import { AppError } from "./http";
import { ROOT } from "./uploads";

/** ZIP من غير ضغط (الصور WebP مضغوطة أصلًا). بيتبعت ملف ملف عشان مايستهلكش الذاكرة. */
export async function* zip(files: AsyncIterable<{ name: string; data: Buffer }>): AsyncGenerator<Buffer> {
  const dir: Buffer[] = [], d = new Date(), time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  let offset = 0;
  for await (const f of files) {
    const name = Buffer.from(f.name), h = Buffer.alloc(26);
    h.writeUInt16LE(20, 0); h.writeUInt16LE(0x0800, 2); h.writeUInt16LE(0, 4); h.writeUInt16LE(time, 6); h.writeUInt16LE(date, 8);
    h.writeUInt32LE(crc32(f.data), 10); h.writeUInt32LE(f.data.length, 14); h.writeUInt32LE(f.data.length, 18); h.writeUInt16LE(name.length, 22);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); h.copy(c, 6); c.writeUInt32LE(offset, 42);
    dir.push(c, name);
    yield Buffer.from("PK\x03\x04", "latin1"); yield h; yield name; yield f.data;
    offset += 30 + name.length + f.data.length;
  }
  const size = dir.reduce((s, b) => s + b.length, 0), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(dir.length / 2, 8); end.writeUInt16LE(dir.length / 2, 10); end.writeUInt32LE(size, 12); end.writeUInt32LE(offset, 16);
  yield* dir; yield end;
}

/** نسخة سليمة من قاعدة البيانات والمتجر شغال (VACUUM INTO)، ومعاها كل الصور المرفوعة */
export async function* backupFiles() {
  if (!databaseFile) throw new AppError("قاعدة البيانات مستضافة برة، خد النسخة من لوحة الاستضافة بتاعتها", 409);
  const tmp = join(tmpdir(), `awel-${randomUUID()}.db`);
  try { await client.execute({ sql: "VACUUM INTO ?", args: [tmp] }); yield { name: "awel.db", data: await readFile(tmp) }; }
  finally { await rm(tmp, { force: true }); }
  for (const f of await readdir(ROOT, { recursive: true, withFileTypes: true }).catch(() => [])) {
    if (!f.isFile() || !f.name.endsWith(".webp")) continue;
    const path = join(f.parentPath, f.name);
    yield { name: `uploads/${path.slice(ROOT.length + 1).replaceAll("\\", "/")}`, data: await readFile(path) };
  }
}
