/**
 * إعدادات التشغيل في مكان واحد. على Railway المسارات والعنوان بيتعرفوا لوحدهم من الـ Volume والدومين،
 * وأي متغير مكتوب صراحة (DATABASE_URL وغيره) له الأولوية.
 */
const env = process.env;
const volume = env.RAILWAY_VOLUME_MOUNT_PATH;
export const onRailway = !!env.RAILWAY_ENVIRONMENT_NAME || !!env.RAILWAY_ENVIRONMENT;
export const isProduction = onRailway || env.NODE_ENV === "production";
export const databaseUrl = env.DATABASE_URL || (volume ? `file:${volume}/awel.db` : "file:./storage/awel.db");
export const databaseFile = databaseUrl.startsWith("file:") ? databaseUrl.slice(5) : null;
export const uploadDir = env.UPLOAD_DIR || (volume ? `${volume}/uploads` : "./storage/uploads");
export const siteUrl = (env.SITE_URL || (env.RAILWAY_PUBLIC_DOMAIN ? `https://${env.RAILWAY_PUBLIC_DOMAIN}` : "http://localhost:3000")).replace(/\/+$/, "");
