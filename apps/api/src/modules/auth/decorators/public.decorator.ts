import { AuthMetadata } from "@auth/enums/auth-metadata.enum";
import { SetMetadata } from "@nestjs/common";

export const Public = () => SetMetadata(AuthMetadata.IS_PUBLIC, true);
