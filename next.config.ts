import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" },
];

const config: NextConfig = {
  poweredByHeader: false,
  agentRules: false,
  serverExternalPackages: ["@libsql/client", "libsql"],
  images: { formats: ["image/webp"], deviceSizes: [420, 640, 828, 1080, 1440, 1920], minimumCacheTTL: 86400 },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};
export default config;
