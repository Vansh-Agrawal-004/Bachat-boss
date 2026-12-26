import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
const config = [
  ...nextVitals,
  ...nextTs,
  {
    ignores: [
      ".deployment/**",
      ".next/**",
      ".next-test/**",
      "next-env.d.ts",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
    ],
  },
];

export default config;
