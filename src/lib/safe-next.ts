/** يقبل مسارات داخلية بس عشان محدش يستخدم صفحة الدخول في تحويل العميل لموقع تاني */
export const safeNext = (v: unknown, fallback = "/account") => (typeof v === "string" && /^\/(?![/\\])[^\s\\]*$/.test(v) ? v : fallback);
