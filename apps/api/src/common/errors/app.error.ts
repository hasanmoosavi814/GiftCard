import { GraphQLError } from "graphql";
import type { ErrorCode } from "@giftcard/types";
import { ERROR_MESSAGES, isUserMistake } from "@giftcard/config";

/**
 * The only error type resolvers should throw.
 *
 * It carries a machine-readable `ErrorCode` that the frontend maps onto copy
 * (`@giftcard/config` -> FRIENDLY_ERRORS), and it never carries a stack or a
 * driver message into the GraphQL response.
 */
export class AppError extends GraphQLError {
  readonly code: ErrorCode;

  constructor(
    code: ErrorCode,
    message?: string,
    extensions?: Record<string, unknown>,
  ) {
    super(message ?? ERROR_MESSAGES[code], {
      extensions: {
        ...extensions,
        code,
        isUserMistake: isUserMistake(code),
      },
    });
    this.code = code;
    this.name = "AppError";
  }

  static unauthenticated(message?: string): AppError {
    return new AppError("UNAUTHENTICATED", message);
  }

  static forbidden(message?: string): AppError {
    return new AppError("FORBIDDEN", message);
  }

  static insufficientRole(required: readonly string[]): AppError {
    return new AppError("INSUFFICIENT_ROLE", undefined, {
      requiredRoles: required,
    });
  }

  static notFound(entity: string, id?: string): AppError {
    return new AppError(
      "RECORD_NOT_FOUND",
      `${entity} not found.`,
      id ? { entity, id } : { entity },
    );
  }

  static badInput(message: string, field?: string): AppError {
    return new AppError(
      "BAD_USER_INPUT",
      message,
      field ? { field } : undefined,
    );
  }

  static validation(
    issues: Array<{ path: string; message: string }>,
  ): AppError {
    return new AppError("VALIDATION_ERROR", undefined, { issues });
  }

  /** Duplicate/uniqueness style failures. Pass a more specific code when known. */
  static conflict(code: ErrorCode = "CONFLICT", message?: string): AppError {
    return new AppError(code, message);
  }

  static internal(message?: string): AppError {
    return new AppError("INTERNAL_SERVER_ERROR", message);
  }
}
