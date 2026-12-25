import { normalizeEgyptPhone } from "@/lib/egypt";
import { loginSchema } from "@/lib/validation";
import { createSession, findByLogin } from "@/server/auth";
import { mergeGuestBasket } from "@/server/basket";
import { hashPassword, sha256, verifyPassword } from "@/server/crypto";
import { AppError, rateLimit, route } from "@/server/http";

export const POST = route({ body: loginSchema, limit: { name: "login", max: 20, windowMs: 15 * 60_000 } }, async ({ body }) => {
  await rateLimit(`login-id:${sha256(body.login.toLowerCase())}`, 8, 15 * 60_000);
  const u = await findByLogin(body.login, normalizeEgyptPhone(body.login));
  // نفس الوقت ونفس الرسالة سواء الحساب موجود أو لأ
  const ok = u ? await verifyPassword(body.password, u.passwordHash) : (await hashPassword(body.password), false);
  if (!u || !ok) throw new AppError("البيانات مش مطابقة. راجع الموبايل أو البريد وكلمة السر.", 401);
  await mergeGuestBasket(u.id);
  await createSession(u);
  return { name: u.name, role: u.role };
});
