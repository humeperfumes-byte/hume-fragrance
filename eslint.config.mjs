import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["scripts/**/*.cjs"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    ".next-magic-test/**",
    "output/**",
    "outputs/**",
    "scratch/**",
    ".wrangler/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".open-next/**",
    "pricing_frontend.js",
  ]),
]);

export default eslintConfig;
