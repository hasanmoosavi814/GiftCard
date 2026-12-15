import { UserStatus } from "@generated/prisma/enums";
import { z } from "zod";

export const userStatusSchema = z.enum(UserStatus);
