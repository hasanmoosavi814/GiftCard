import { DOCS_DESCRIPTION, DOCS_TITLE } from "@docs/utils/docs.constants";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { DOCS_VERSION } from "@docs/utils/docs.constants";
import { SecurityScheme } from "@docs/enums/security-scheme.enum";
import { AuthCookie } from "@auth/enums/auth-cookie.enum";
import { HttpHeader } from "@common/enums/http-header.enum";
import { DocsPath } from "@docs/enums/docs-path.enum";

import type { INestApplication } from "@nestjs/common";
import type { OpenAPIObject } from "@nestjs/swagger";

export const buildOpenApiDocument = (app: INestApplication): OpenAPIObject => {
  const config = new DocumentBuilder()
    .setTitle(DOCS_TITLE)
    .setVersion(DOCS_VERSION)
    .setDescription(DOCS_DESCRIPTION)
    .addCookieAuth(
      AuthCookie.ACCESS_TOKEN,
      {
        type: "apiKey",
        in: "cookie",
        description: "Set by register, login and refresh. Leave empty here.",
      },
      SecurityScheme.ACCESS,
    )
    .addCookieAuth(
      AuthCookie.REFRESH_TOKEN,
      {
        type: "apiKey",
        in: "cookie",
        description: "Set by register, login and refresh. Leave empty here.",
      },
      SecurityScheme.REFRESH,
    )
    .addApiKey(
      {
        type: "apiKey",
        in: "header",
        name: HttpHeader.CSRF_TOKEN,
        description: "csrfToken from GET /api/v1/auth/csrf.",
      },
      SecurityScheme.CSRF,
    )
    .build();

  return SwaggerModule.createDocument(app, config);
};

export const serveDocs = (app: INestApplication): void =>
  SwaggerModule.setup(DocsPath.UI, app, () => buildOpenApiDocument(app), {
    raw: ["json"],
    jsonDocumentUrl: DocsPath.JSON,
    customSiteTitle: DOCS_TITLE,
  });
