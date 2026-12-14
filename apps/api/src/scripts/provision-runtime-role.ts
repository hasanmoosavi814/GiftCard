import { provisionRuntimeRole } from "@database/helpers/runtime-role.helper";
import { ProvisionResult } from "@database/enums/provision-result.enum";

void provisionRuntimeRole(
  process.env.DATABASE_URL_UNPOOLED,
  process.env.DATABASE_URL,
).then((result) => {
  console.log(result);
  process.exitCode = result === ProvisionResult.PROVISIONED ? 0 : 1;
});
