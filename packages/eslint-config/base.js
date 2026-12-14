import js from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";

/**
 * Shared flat ESLint config for every workspace in the monorepo.
 * Framework specific rules live in `./next.js` and `./nest.js`.
 *
 * @type {import("eslint").Linter.Config[]}
 */
export const baseConfig = [
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/.next/**",
      "**/.turbo/**",
      "**/coverage/**",
      "**/generated/**",
      "**/public/**",
      "**/*.d.ts",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx,js,jsx,mjs,cjs}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
    },
  },
  {
    // `.cjs` files are CommonJS regardless of the package's "type" field.
    files: ["**/*.cjs"],
    languageOptions: {
      sourceType: "commonjs",
      globals: { ...globals.node },
    },
  },
  {
    // Build/tooling scripts are Node programs and may log freely.
    files: ["**/scripts/**/*.{ts,js,mjs,cjs}", "**/*.config.{ts,js,mjs,cjs}"],
    languageOptions: {
      globals: { ...globals.node },
    },
    rules: {
      "no-console": "off",
      "no-undef": "off",
    },
  },
];

export const appImportAliasPatterns = [
  {
    regex: "^\\.\\.(/|$)",
    message: "Import modules outside the current folder through the @/ alias.",
  },
  {
    regex: "^@giftcard/[^/]+/(src|dist)(/|$)",
    message: "Import a shared package by its name, not its internals.",
  },
];

export const appImportAliasConfig = {
  files: ["src/**/*.{ts,tsx}"],
  rules: {
    "no-restricted-imports": ["error", { patterns: appImportAliasPatterns }],
  },
};

export default baseConfig;
