import { CreateAdminResult } from "@auth/enums/create-admin-result.enum";
import { createAdmin } from "@auth/helpers/create-admin.helper";

void createAdmin(process.env).then((result) => {
  console.log(result);
  process.exitCode = result === CreateAdminResult.CREATED ? 0 : 1;
});
