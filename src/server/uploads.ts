import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import sharp from "sharp";
import { uploadDir } from "@/lib/config";
import { randomToken } from "./crypto";
import { AppError } from "./http";

/**
 * تخزين الصور. النسخة الحالية بتحفظ على القرص (uploadDir في lib/config.ts).
 * على استضافة من غير قرص دائم (زي Vercel) استبدل الدالتين دول بتخزين S3/R2 بنفس الشكل، وباقي النظام مش محتاج تغيير.
 */
export const ROOT = resolve(/* turbopackIgnore: true */ uploadDir);
export const MAX_UPLOAD = 8 * 1024 * 1024;
const OK = new Set(["jpeg", "png", "webp", "avif"]);

export async function saveImage(file: File) {
  if (!file.size) throw new AppError("الملف فاضي", 422);
  if (file.size > MAX_UPLOAD) throw new AppError("الصورة أكبر من 8 ميجا", 413);
  const buf = Buffer.from(await file.arrayBuffer());
  // نقرأ نوع الصورة من محتواها مش من اسمها، ونعيد ترميزها فأي حاجة مستخبية جواها بتتشال
  let out: Buffer;
  try {
    const img = sharp(buf, { limitInputPixels: 50_000_000 });
    const meta = await img.metadata();
    if (!meta.format || !(OK.has(meta.format) || meta.format === "heif")) throw new Error("format");
    out = await img.rotate().resize(1400, 1400, { fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();
  } catch { throw new AppError("الملف ده مش صورة مدعومة. ارفع JPG أو PNG أو WebP.", 415); }
  const dir = new Date().toISOString().slice(0, 7), name = `${randomToken(12)}.webp`;
  await mkdir(join(/* turbopackIgnore: true */ ROOT, dir), { recursive: true });
  await writeFile(join(/* turbopackIgnore: true */ ROOT, dir, name), out);
  return `/media/${dir}/${name}`;
}
export async function readImage(parts: string[]) {
  if (!parts.every((p) => /^[\w-]+(\.webp)?$/.test(p))) return null;
  const path = resolve(/* turbopackIgnore: true */ ROOT, ...parts);
  if (!path.startsWith(ROOT + sep) || !path.endsWith(".webp")) return null;
  return readFile(path).catch(() => null);
}
