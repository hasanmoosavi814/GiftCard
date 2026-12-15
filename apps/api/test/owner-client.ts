import { PrismaPg } from "@prisma/adapter-pg";
import { inject } from "vitest";

import { PrismaClient } from "@generated/prisma/client";

export const createClient = (connectionString: string) =>
  new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

export const createOwnerClient = () => createClient(inject("databaseUrl"));
