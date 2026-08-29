import js from "@eslint/js";
import globals from "globals";
import tseslint from "@typescript-eslint/eslint-plugin";
import tsParser from "@typescript-eslint/parser";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";

export default [
  {
    ignores: [
      "node_modules/**",
      "dist/**",
      "**/dist/**",
      "**/dist-ts/**",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
      "packages/database/generated/**",
      "Mascotaurbana/**"
    ]
  },
  js.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        project: [
          "./tsconfig.eslint.json",
          "./apps/api/tsconfig.json",
          "./apps/web/tsconfig.json",
          "./apps/worker/tsconfig.json",
          "./packages/domain/tsconfig.json",
          "./packages/config/tsconfig.json",
          "./packages/contracts/tsconfig.json",
          "./packages/database/tsconfig.json",
          "./packages/ui/tsconfig.json"
        ],
        tsconfigRootDir: import.meta.dirname
      },
      globals: {
        ...globals.node,
        ...globals.browser
      }
    },
    plugins: {
      "@typescript-eslint": tseslint,
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh
    },
    rules: {
      ...tseslint.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-floating-promises": "off",
      "@typescript-eslint/consistent-type-imports": "off",
      "react-refresh/only-export-components": "off"
    }
  }
];
