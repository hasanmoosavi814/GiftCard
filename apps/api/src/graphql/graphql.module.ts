import { GraphQLModule as NestGraphQLModule } from "@nestjs/graphql";
import { ApolloDriver, ApolloDriverConfig } from "@nestjs/apollo";
import { createGraphQLContext } from "./graphql-context";
import { formatGraphQLError } from "@/common/errors/format-graphql-error";
import { ConfigService } from "@nestjs/config";
import { Module } from "@nestjs/common";
import { join } from "node:path";

import type { AppConfig } from "@/config/configuration";

@Module({
  imports: [
    NestGraphQLModule.forRootAsync<ApolloDriverConfig>({
      driver: ApolloDriver,
      inject: [ConfigService],
      useFactory: (configService: ConfigService): ApolloDriverConfig => {
        const app = configService.getOrThrow<AppConfig>("app");
        const devTooling = app.graphqlPlayground;

        return {
          autoSchemaFile: join(process.cwd(), "schema.gql"),
          sortSchema: true,
          path: "/graphql",
          graphiql: devTooling,
          introspection: devTooling,
          context: createGraphQLContext,
          includeStacktraceInErrorResponses: false,
          formatError: (formatted, error) =>
            formatGraphQLError(formatted, error, { includeDebug: devTooling }),
        };
      },
    }),
  ],
})
export class GraphQLModule {}
