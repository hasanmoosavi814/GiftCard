import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const monorepoRoot = path.resolve(process.cwd(), "..", "..");

const nextConfig: NextConfig = {
  output: "standalone",
  transpilePackages: [
    "@giftcard/config",
    "@giftcard/types",
    "@giftcard/ui",
    "@giftcard/validation",
  ],

  outputFileTracingRoot: monorepoRoot,
};

const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
