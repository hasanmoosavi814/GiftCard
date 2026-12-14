import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import next from "@next/eslint-plugin-next";
import { appImportAliasPatterns, baseConfig } from "./base.js";

const LOCALIZED_NAVIGATION_MESSAGE =
  "Use the locale-aware version from @/i18n/navigation.";

const PHYSICAL_DIRECTION_CLASS =
  "/(^|[\\s:])!?-?(m[lr]|p[lr]|left|right|scroll-[mp][lr]|rounded-([lr]|tl|tr|bl|br)|border-[lr]|text-(left|right)|float-(left|right)|clear-(left|right))($|[\\s\\[-])/";

const PHYSICAL_DIRECTION_MESSAGE =
  "Use logical Tailwind utilities (ms/me, ps/pe, start/end, text-start/end, border-s/e, rounded-s/e) so the layout mirrors in Arabic (RTL).";

const CLASS_CALLEES = "/^(cn|cva|clsx|twMerge)$/";

/**
 * ESLint config for the Next.js application.
 * Rule set intentionally mirrors the pre-monorepo `eslint.config.mjs`
 * so that existing code keeps linting exactly as before.
 *
 * @type {import("eslint").Linter.Config[]}
 */
export const nextConfig = [
  ...baseConfig,
  {
    files: ["**/*.{ts,tsx,js,jsx}"],
    plugins: {
      react,
      "react-hooks": reactHooks,
      "@next/next": next,
    },
    settings: {
      react: { version: "detect" },
    },
    rules: {
      "react/react-in-jsx-scope": "off",
      "react/jsx-uses-react": "off",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: appImportAliasPatterns,
          paths: [
            { name: "next/link", message: LOCALIZED_NAVIGATION_MESSAGE },
            {
              name: "next/navigation",
              importNames: [
                "redirect",
                "permanentRedirect",
                "useRouter",
                "usePathname",
              ],
              message: LOCALIZED_NAVIGATION_MESSAGE,
            },
          ],
        },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: `JSXAttribute[name.name='className'] Literal[value=${PHYSICAL_DIRECTION_CLASS}]:not(CallExpression[callee.name=${CLASS_CALLEES}] Literal)`,
          message: PHYSICAL_DIRECTION_MESSAGE,
        },
        {
          selector: `JSXAttribute[name.name='className'] TemplateElement[value.raw=${PHYSICAL_DIRECTION_CLASS}]`,
          message: PHYSICAL_DIRECTION_MESSAGE,
        },
        {
          selector: `CallExpression[callee.name=${CLASS_CALLEES}] Literal[value=${PHYSICAL_DIRECTION_CLASS}]`,
          message: PHYSICAL_DIRECTION_MESSAGE,
        },
      ],
    },
  },
];

export default nextConfig;
