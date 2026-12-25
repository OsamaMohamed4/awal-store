import { NextResponse, type NextRequest } from "next/server";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { db, rateLimits } from "@/db";
import { getUser, type CurrentUser } from "./auth";

export class AppError extends Error {
  constructor(message: string, public status = 400, public fields?: Record<string, string>, public code?: string) { super(message); }
}
type Ctx<B, P> = { req: NextRequest; body: B; params: P; user: CurrentUser | null };
type Options<S extends z.ZodType | undefined> = { auth?: "user" | "admin"; body?: S; limit?: { name: string; max: number; windowMs: number } };

/** x-real-ip بيكتبه الـ proxy. أول قيمة في x-forwarded-for العميل يقدر يزورها، فمابنعتمدش عليها. */
export const clientIp = (req: NextRequest) => req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";

export async function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const [row] = await db.insert(rateLimits).values({ key, count: 1, resetAt: now + windowMs })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${rateLimits.resetAt} < ${now} then 1 else ${rateLimits.count} + 1 end`,
        resetAt: sql`case when ${rateLimits.resetAt} < ${now} then ${now + windowMs} else ${rateLimits.resetAt} end`,
      },
    }).returning();
  if (row.count > max) throw new AppError(`محاولات كتير. جرب تاني بعد ${Math.max(1, Math.ceil((row.resetAt - now) / 60000))} دقيقة.`, 429);
}

/** يمنع أي موقع تاني يبعت طلبات تعديل بجلسة العميل (CSRF) */
function sameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin) return req.headers.get("sec-fetch-site") !== "cross-site";
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try { return new URL(origin).host === host; } catch { return false; }
}

export function fieldErrors(e: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of e.issues) out[i.path.join(".") || "_"] ??= i.message;
  return out;
}

/** غلاف موحد لكل الـ API: صلاحيات + تحقق من البيانات + شكل ثابت للأخطاء */
export function route<S extends z.ZodType | undefined = undefined, P = Record<string, never>>(
  opts: Options<S>, handler: (ctx: Ctx<S extends z.ZodType ? z.output<S> : undefined, P>) => Promise<unknown>,
) {
  return async (req: NextRequest, extra: { params: Promise<P> }) => {
    try {
      if (req.method !== "GET" && !sameOrigin(req)) throw new AppError("الطلب مرفوض", 403);
      const user = await getUser();
      if (opts.auth && !user) throw new AppError("سجل دخولك الأول", 401);
      if (opts.auth === "admin" && user?.role !== "admin") throw new AppError("الصفحة دي للإدارة بس", 403);
      if (opts.limit) await rateLimit(`${opts.limit.name}:${clientIp(req)}`, opts.limit.max, opts.limit.windowMs);
      let body: unknown;
      if (opts.body) {
        const raw = await req.json().catch(() => { throw new AppError("البيانات المبعوتة مش مفهومة"); });
        const parsed = opts.body.safeParse(raw);
        if (!parsed.success) { const f = fieldErrors(parsed.error); throw new AppError(Object.values(f)[0] ?? "راجع البيانات", 422, f); }
        body = parsed.data;
      }
      const data = await handler({ req, body: body as never, params: await extra.params, user });
      return data instanceof Response ? data : NextResponse.json({ data: data ?? null }, { headers: { "Cache-Control": "no-store" } });
    } catch (e) {
      if (e instanceof AppError) return NextResponse.json({ error: { message: e.message, fields: e.fields, code: e.code } }, { status: e.status });
      console.error(`[api] ${req.method} ${req.nextUrl.pathname}`, e);
      return NextResponse.json({ error: { message: "حصلت مشكلة عندنا. جرب تاني بعد شوية." } }, { status: 500 });
    }
  };
}
