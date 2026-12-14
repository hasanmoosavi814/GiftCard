import { GraphQLError, GraphQLFormattedError } from "graphql";
import { HttpException, HttpStatus, Logger } from "@nestjs/common";
import { ERROR_MESSAGES, isUserMistake } from "@giftcard/config";
import { Prisma } from "@/generated/prisma/client";

import type { ErrorCode } from "@giftcard/types";

const logger = new Logger("GraphQL");

const APOLLO_CODE_MAP: Record<string, ErrorCode> = {
  GRAPHQL_VALIDATION_FAILED: "BAD_USER_INPUT",
  GRAPHQL_PARSE_FAILED: "BAD_USER_INPUT",
  BAD_USER_INPUT: "BAD_USER_INPUT",
  UNAUTHENTICATED: "UNAUTHENTICATED",
  FORBIDDEN: "FORBIDDEN",
  PERSISTED_QUERY_NOT_FOUND: "BAD_USER_INPUT",
  PERSISTED_QUERY_NOT_SUPPORTED: "BAD_USER_INPUT",
};

function mapPrismaCode(code: string): ErrorCode {
  switch (code) {
    case "P2002":
      return "DUPLICATE_ENTRY";
    case "P2025":
      return "RECORD_NOT_FOUND";
    case "P2003":
    case "P2014":
      return "CONFLICT";
    default:
      return "DATABASE_ERROR";
  }
}

function resolveCode(error: GraphQLError): ErrorCode {
  const original = error.originalError;

  if (original instanceof Prisma.PrismaClientKnownRequestError)
    return mapPrismaCode(original.code);

  if (
    original instanceof Prisma.PrismaClientInitializationError ||
    original instanceof Prisma.PrismaClientRustPanicError
  )
    return "DATABASE_ERROR";

  if (original instanceof Prisma.PrismaClientValidationError)
    return "BAD_USER_INPUT";

  if (original instanceof HttpException) {
    switch (original.getStatus()) {
      case HttpStatus.BAD_REQUEST:
        return "BAD_USER_INPUT";
      case HttpStatus.UNAUTHORIZED:
        return "UNAUTHENTICATED";
      case HttpStatus.FORBIDDEN:
        return "FORBIDDEN";
      case HttpStatus.NOT_FOUND:
        return "RECORD_NOT_FOUND";
      case HttpStatus.CONFLICT:
        return "CONFLICT";
      case HttpStatus.TOO_MANY_REQUESTS:
        return "TOO_MANY_REQUESTS";
      default:
        return "INTERNAL_SERVER_ERROR";
    }
  }

  const raw = error.extensions?.code;
  if (typeof raw === "string") {
    if (raw in ERROR_MESSAGES) return raw as ErrorCode;
    if (raw in APOLLO_CODE_MAP) return APOLLO_CODE_MAP[raw] as ErrorCode;
  }
  return "INTERNAL_SERVER_ERROR";
}

export function formatGraphQLError(
  formatted: GraphQLFormattedError,
  error: unknown,
  options: { includeDebug: boolean },
): GraphQLFormattedError {
  const graphQLError =
    error instanceof GraphQLError
      ? error
      : new GraphQLError(formatted.message, { originalError: error as Error });

  const code = resolveCode(graphQLError);
  const userFacing = isUserMistake(code);

  if (!userFacing) {
    logger.error(
      `${code}: ${graphQLError.message}`,
      graphQLError.originalError?.stack ?? graphQLError.stack,
    );
  }

  const {
    code: _ignored,
    stacktrace: _stack,
    ...safeExtensions
  } = (graphQLError.extensions ?? {}) as Record<string, unknown>;

  return {
    message: userFacing ? graphQLError.message : ERROR_MESSAGES[code],
    path: formatted.path,
    locations: options.includeDebug ? formatted.locations : undefined,
    extensions: {
      ...safeExtensions,
      code,
      isUserMistake: userFacing,
    },
  };
}
