import type { INestApplication } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";

import { buildOpenApiDocument } from "@docs/helpers/openapi.helper";

import { BrowserClient, PASSWORD } from "./browser-client";
import { openWallet, topUp, transfer } from "./money-client";
import { createOwnerClient } from "./owner-client";
import { startTestApp } from "./test-app";

const DOCS_ORIGIN = "http://localhost:4000";
const CONTRACT_FILE = resolve(
  __dirname,
  "../../../packages/api-client/openapi.json",
);

type RouteLayer = {
  route?: { path: string; methods: Record<string, boolean> };
};
type Schema = Record<string, unknown>;
type Contract = {
  paths: Record<
    string,
    Record<
      string,
      {
        security?: Array<Record<string, unknown>>;
        responses: Record<
          string,
          { content?: { "application/json": { schema: Schema } } }
        >;
      }
    >
  >;
  components: { schemas: Record<string, Schema> };
};

const isProbe = (path: string) => path.includes("/probe/");

const closeObjects = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(closeObjects);
  if (typeof value !== "object" || value === null) return value;

  const entries = Object.entries(value).map(([key, child]) => [
    key,
    key === "$ref"
      ? String(child).replace("#/components/schemas/", "#/$defs/")
      : closeObjects(child),
  ]);
  const schema = Object.fromEntries(entries) as Schema;
  if (schema.nullable === true) {
    delete schema.nullable;
    delete schema.type;
    const reference = (schema.allOf as Schema[] | undefined)?.[0];
    return {
      anyOf: [reference ?? { type: "string" }, { type: "null" }],
    };
  }
  return "properties" in schema
    ? { ...schema, additionalProperties: false }
    : schema;
};

describe("API documentation", () => {
  let app: INestApplication;
  let url: string;
  let contract: Contract;

  beforeAll(async () => {
    ({ app, url } = await startTestApp());
    const document = buildOpenApiDocument(app);
    contract = JSON.parse(JSON.stringify(document)) as Contract;
    for (const path of Object.keys(contract.paths))
      if (isProbe(path)) delete contract.paths[path];
  });

  afterAll(() => app.close());

  const expectContract = (
    method: string,
    path: string,
    { status, json }: { status: number; json: unknown },
  ) => {
    const schema =
      contract.paths[path]?.[method]?.responses[String(status)]?.content?.[
        "application/json"
      ].schema;
    expect(schema, `${method} ${path} ${status}`).toBeDefined();
    const validator = z.fromJSONSchema({
      ...(closeObjects(schema) as Schema),
      $defs: closeObjects(contract.components.schemas) as Schema,
    } as Parameters<typeof z.fromJSONSchema>[0]);
    const result = validator.safeParse(json);
    expect(result.error?.issues ?? [], `${method} ${path} ${status}`).toEqual(
      [],
    );
  };

  it("covers exactly the routes the API serves", () => {
    const { router } = (app as NestExpressApplication)
      .getHttpAdapter()
      .getInstance() as unknown as {
      router: { stack: RouteLayer[] };
    };
    const served = router.stack
      .flatMap(({ route }) =>
        route && Object.keys(route.methods).length === 1
          ? Object.keys(route.methods).map(
              (method) => `${method} ${route.path}`,
            )
          : [],
      )
      .filter((route) => !isProbe(route));
    const documented = Object.entries(contract.paths).flatMap(
      ([path, operations]) =>
        Object.keys(operations).map((method) => `${method} ${path}`),
    );

    expect(served.length).toBeGreaterThan(0);
    expect(documented.sort()).toEqual([...new Set(served)].sort());
  });

  it("matches the committed contract the client types come from", () => {
    const committed = JSON.parse(
      readFileSync(CONTRACT_FILE, "utf8"),
    ) as Contract;
    expect(committed.paths).toEqual(contract.paths);
    expect(committed.components).toEqual(contract.components);
  });

  it("requires the CSRF token on every mutation and a session elsewhere", () => {
    const publicReads = ["/health", "/api/v1/auth/csrf"];
    for (const [path, operations] of Object.entries(contract.paths))
      for (const [method, { security = [], responses }] of Object.entries(
        operations,
      )) {
        const schemes = Object.keys(security[0] ?? {});
        if (method !== "get") {
          expect(schemes).toContain("csrfToken");
          expect(Object.keys(responses)).toContain("403");
        } else if (!publicReads.includes(path)) {
          expect(schemes).toEqual(["accessCookie"]);
          expect(Object.keys(responses)).toContain("401");
        }
      }
  });

  it("describes real responses without undocumented fields", async () => {
    const prisma = createOwnerClient();
    const v1 = "/api/v1";
    const sender = await openWallet(prisma, url);
    const recipient = await openWallet(prisma, url);
    const { client } = sender;
    const anonymous = await new BrowserClient(url).fetchCsrfToken();

    expectContract("get", `${v1}/auth/csrf`, await client.get("/auth/csrf"));
    await client.fetchCsrfToken();
    expectContract("get", `${v1}/auth/me`, await client.get("/auth/me"));
    expectContract("get", `${v1}/auth/me`, await anonymous.get("/auth/me"));
    expectContract(
      "post",
      `${v1}/auth/login`,
      await anonymous.post("/auth/login", {
        email: sender.email,
        password: PASSWORD,
      }),
    );
    expectContract(
      "post",
      `${v1}/auth/register`,
      await client.post("/auth/register", {
        email: sender.email,
        password: PASSWORD,
      }),
    );
    expectContract("post", `${v1}/wallet/topups`, await topUp(client, "10000"));
    expectContract("post", `${v1}/wallet/topups`, await topUp(client, "0"));
    expectContract(
      "post",
      `${v1}/wallet/transfers`,
      await transfer(client, recipient.email, "8000"),
    );
    expectContract(
      "post",
      `${v1}/wallet/transfers`,
      await transfer(client, recipient.email, "8000"),
    );
    expectContract("get", `${v1}/wallet`, await client.get("/wallet"));
    expectContract(
      "get",
      `${v1}/wallet/transactions`,
      await client.get("/wallet/transactions?limit=1"),
    );
    expectContract(
      "get",
      `${v1}/wallet/transactions`,
      await client.get("/wallet/transactions?limit=0"),
    );
    expectContract(
      "get",
      `${v1}/admin/users`,
      await client.get("/admin/users"),
    );
    expectContract(
      "post",
      `${v1}/auth/refresh`,
      await client.post("/auth/refresh"),
    );

    await prisma.user.update({
      where: { id: recipient.userId },
      data: { role: "ADMIN" },
    });
    for (const path of ["/admin/users", "/admin/transactions"])
      expectContract(
        "get",
        `${v1}${path}`,
        await recipient.client.get(`${path}?limit=100`),
      );
    await prisma.$disconnect();
  });

  describe("exposure", () => {
    const readStatuses = async (baseUrl: string) =>
      Promise.all(
        ["/docs", "/docs-json", "/docs-yaml"].map(
          async (path) => (await fetch(`${baseUrl}${path}`)).status,
        ),
      );

    const logInFromDocs = async (baseUrl: string) => {
      const client = await new BrowserClient(baseUrl).fetchCsrfToken();
      const attempt = (headers: Record<string, string>) =>
        client.post(
          "/auth/login",
          { email: "nobody@example.test", password: PASSWORD },
          headers,
        );
      return [
        (await attempt({ Origin: DOCS_ORIGIN })).status,
        (await attempt({ Origin: DOCS_ORIGIN, "X-CSRF-Token": "x" })).status,
        (await attempt({ Origin: "http://localhost:4001" })).status,
      ];
    };

    it("stays off and distrusts the docs origin by default", async () => {
      expect(await readStatuses(url)).toEqual([404, 404, 404]);
      expect(await logInFromDocs(url)).toEqual([403, 403, 403]);
    });

    it("serves the UI and JSON once its origin is configured", async () => {
      process.env.API_DOCS_ORIGIN = DOCS_ORIGIN;
      const documented = await startTestApp();
      process.env.API_DOCS_ORIGIN = "";
      try {
        expect(await readStatuses(documented.url)).toEqual([200, 200, 404]);
        expect(await logInFromDocs(documented.url)).toEqual([401, 403, 403]);
      } finally {
        await documented.app.close();
      }
    });
  });
});
