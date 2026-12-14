import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from "@nestjs/common";
import { GqlExecutionContext } from "@nestjs/graphql";
import { Observable, tap } from "rxjs";
import type { GraphQLContext } from "@/graphql/graphql-context";

/**
 * Logs one line per GraphQL operation with its duration and the acting user.
 * Field-level resolvers are skipped so a list of 50 rows logs once, not 51.
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger("GraphQL");

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType<"graphql">() !== "graphql") {
      return next.handle();
    }

    const gqlContext = GqlExecutionContext.create(context);
    const info = gqlContext.getInfo<{
      parentType: { name: string };
      fieldName: string;
    }>();

    if (
      info.parentType.name !== "Query" &&
      info.parentType.name !== "Mutation"
    ) {
      return next.handle();
    }

    const ctx = gqlContext.getContext<GraphQLContext>();
    const startedAt = Date.now();
    const actor = ctx.user ? `${ctx.user.role}:${ctx.user.id}` : "anonymous";

    return next.handle().pipe(
      tap({
        next: () =>
          this.logger.log(
            `${info.parentType.name}.${info.fieldName} ${Date.now() - startedAt}ms [${actor}]`,
          ),
        error: (error: Error) =>
          this.logger.warn(
            `${info.parentType.name}.${info.fieldName} failed after ${Date.now() - startedAt}ms [${actor}]: ${error.message}`,
          ),
      }),
    );
  }
}
