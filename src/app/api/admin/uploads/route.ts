import { AppError, route } from "@/server/http";
import { MAX_UPLOAD, saveImage } from "@/server/uploads";
export const POST = route({ auth: "admin" }, async ({ req }) => {
  if (Number(req.headers.get("content-length") ?? 0) > MAX_UPLOAD + 100_000) throw new AppError("الصورة أكبر من 8 ميجا", 413);
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) throw new AppError("اختار صورة", 422);
  return { url: await saveImage(file) };
});
