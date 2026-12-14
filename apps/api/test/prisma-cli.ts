import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const API_ROOT = resolve(__dirname, "..");
const PRISMA_CLI = createRequire(__filename).resolve("prisma/build/index.js");

export const runPrismaCli = (databaseUrl: string, args: string[]) => {
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [PRISMA_CLI, ...args],
    {
      cwd: API_ROOT,
      encoding: "utf8",
      env: {
        ...process.env,
        DATABASE_URL: databaseUrl,
        DATABASE_URL_UNPOOLED: databaseUrl,
      },
    },
  );

  return { status, output: `${stdout}${stderr}` };
};
