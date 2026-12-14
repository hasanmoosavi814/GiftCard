import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": resolve(import.meta.dirname, "src") },
  },
  test: {
    include: ["test/**/*.spec.ts"],
    globalSetup: "./test/global-setup.ts",
    setupFiles: "./test/setup-env.ts",
    hookTimeout: 60_000,
    testTimeout: 30_000,
  },
});
