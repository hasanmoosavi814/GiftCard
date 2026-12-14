import globals from "globals";
import { appImportAliasConfig, baseConfig } from "./base.js";

/**
 * ESLint config for the NestJS application.
 * Decorator-heavy Nest code needs the interface/class member rules relaxed.
 *
 * @type {import("eslint").Linter.Config[]}
 */
export const nestConfig = [
  ...baseConfig,
  {
    files: ["**/*.ts"],
    languageOptions: {
      globals: { ...globals.node, ...globals.jest },
      sourceType: "module",
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      // Nest resolvers/services rely on parameter decorators and DI metadata.
      "@typescript-eslint/no-extraneous-class": "off",
    },
  },
  appImportAliasConfig,
];

export default nestConfig;
