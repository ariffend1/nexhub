import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Custom ignores for v4.1 cleanup:
    "scripts/**",
    "prisma/**",
    "*.js",
    // Backup folders:
    "**/backups/**",
    "**/backup_v*/**",
    "**/backup/**",
    "backup_v1_stable/**",
    "src_backup_*/**",
    "src/backup/**",
  ]),
  // Custom rules to reduce noise
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "warn", // Downgrade from error
      "@typescript-eslint/no-unused-vars": ["warn", {
        "argsIgnorePattern": "^_",
        "varsIgnorePattern": "^_"
      }],
    }
  }
]);

export default eslintConfig;

