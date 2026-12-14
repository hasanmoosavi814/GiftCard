import nextConfig from "@giftcard/eslint-config/next";

/**
 * The Next.js app lints with the shared flat config; the rule set is
 * identical to the pre-monorepo `eslint.config.mjs`.
 */
export default [
  ...nextConfig,
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "dist/**",
      "out/**",
      "public/**",
      "next-env.d.ts",
    ],
  },
];
