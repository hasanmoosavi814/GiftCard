import { parseMinorUnits } from "@common/helpers/minor-units.helper";
import { ValidateBy } from "class-validator";
import { ErrorCode } from "@common/enums/error-code.enum";

export const IsMinorUnits = () =>
  ValidateBy(
    {
      name: "isMinorUnits",
      validator: {
        validate: (value: unknown) =>
          typeof value === "string" && parseMinorUnits(value) !== null,
        defaultMessage: () => "$property is invalid",
      },
    },
    { context: { errorCode: ErrorCode.INVALID_AMOUNT } },
  );
