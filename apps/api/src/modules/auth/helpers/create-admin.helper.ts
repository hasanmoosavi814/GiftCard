import { CreateAdminResult } from "@auth/enums/create-admin-result.enum";
import { isUniqueViolation } from "@common/helpers/error.helper";
import { registerSchema } from "@giftcard/validation";
import { PrismaService } from "@database/prisma.service";
import { hashPassword } from "@auth/helpers/password.helper";
import { Role } from "@generated/prisma/enums";

export const createAdmin = async (
  environment: NodeJS.ProcessEnv,
): Promise<CreateAdminResult> => {
  const credentials = registerSchema.safeParse({
    email: environment.ADMIN_EMAIL,
    password: environment.ADMIN_PASSWORD,
  });
  if (!credentials.success) return CreateAdminResult.INVALID_CREDENTIALS;

  const { email, password } = credentials.data;
  const prismaService = new PrismaService();
  try {
    await prismaService.user.create({
      data: {
        email,
        passwordHash: await hashPassword(password),
        role: Role.ADMIN,
      },
      select: { id: true },
    });
    return CreateAdminResult.CREATED;
  } catch (error) {
    return isUniqueViolation(error)
      ? CreateAdminResult.EMAIL_TAKEN
      : CreateAdminResult.FAILED;
  } finally {
    await prismaService.$disconnect();
  }
};
