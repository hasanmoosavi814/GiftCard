import type { ValidationError } from "class-validator";
import { AppError } from "./app.error";

function collectIssues(
  errors: ValidationError[],
  parentPath = "",
): Array<{ path: string; message: string }> {
  return errors.flatMap((error) => {
    const path = parentPath
      ? `${parentPath}.${error.property}`
      : error.property;

    const own = Object.values(error.constraints ?? {}).map((message) => ({
      path,
      message,
    }));

    const nested = error.children?.length
      ? collectIssues(error.children, path)
      : [];

    return [...own, ...nested];
  });
}

/**
 * `ValidationPipe`'s default `BadRequestException` is an HTTP concept that the
 * GraphQL error formatter cannot classify, so it would surface as a generic
 * 500. Converting to `AppError` here keeps every client-visible failure inside
 * the shared error-code vocabulary, with the offending fields attached.
 */
export function validationExceptionFactory(
  errors: ValidationError[],
): AppError {
  const issues = collectIssues(errors);

  return issues.length > 0
    ? AppError.validation(issues)
    : AppError.badInput("Please check your input data.");
}
