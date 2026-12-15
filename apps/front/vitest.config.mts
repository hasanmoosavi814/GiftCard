import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    include: ["test/**/*.spec.{ts,tsx}"],
    server: { deps: { inline: ["next-intl"] } },
  },
});
