import { defineConfig, devices } from "@playwright/test";
const env = { DATABASE_URL: "file:./storage/test.db", UPLOAD_DIR: "./storage/test-uploads", SITE_URL: "http://localhost:3100", ADMIN_EMAIL: "admin@awel.local", ADMIN_PASSWORD: "Awel-Demo-2026" };
/** الاختبارات بتشتغل على قاعدة بيانات منفصلة (storage/test.db) ومابتلمسش بياناتك. لازم npm run build الأول. */
export default defineConfig({
  testDir: "./tests/e2e", workers: 1, timeout: 60_000, expect: { timeout: 10_000 }, reporter: [["list"]],
  use: { baseURL: "http://localhost:3100", launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}, locale: "ar-EG", trace: "retain-on-failure" },
  webServer: { command: "node --import tsx scripts/reset.ts --yes && npx next start -p 3100", url: "http://localhost:3100", env, timeout: 180_000, reuseExistingServer: false },
  projects: [{ name: "chrome", use: { ...devices["Desktop Chrome"], viewport: { width: 1360, height: 850 } } }],
});
