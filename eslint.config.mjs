import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";
export default [...next, ...ts, { ignores: [".next/**", "test-results/**", "next-env.d.ts"] }, { rules: { "react-hooks/set-state-in-effect": "off", "react-hooks/purity": "off" /* صفحات السيرفر بتقرا الوقت الحالي عن قصد */, "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }] } }];
