import { readFile } from "node:fs/promises";
import SwaggerParser from "@apidevtools/swagger-parser";
import express, { type Express, type Router } from "express";
import request from "supertest";
import { beforeAll, describe, expect, it, vi } from "vitest";

const DESCRIPTION_FILE = "docs/openapi.yaml";
const HTTP_METHODS = [
  "get",
  "post",
  "put",
  "patch",
  "delete",
  "head",
  "options",
  "trace",
];

type Layer = Router["stack"][number];

let app: Express;
// Every app.use(path, router) call. Express does not keep the path of a
// mounted router, so the calls are recorded while app.ts loads.
let mounts: { path: string; stack: Layer[] }[];

beforeAll(async () => {
  const use = vi.spyOn(express.application, "use");
  ({ app } = await import("../app.ts"));
  mounts = (use.mock.calls as unknown[][]).flatMap((args) => {
    const path = typeof args[0] === "string" ? args[0] : "";
    const handlers = args
      .flat(Infinity)
      .filter((value) => typeof value === "function");
    return handlers.flatMap((handler) => {
      if (isRouter(handler)) {
        return [{ path, stack: handler.stack }];
      }
      // Its endpoints are unknown, so they would be skipped silently. Only an
      // Express app has "engine".
      if (path !== "" || "engine" in handler) {
        throw new Error(`Unknown handler at "${path}": extend this test`);
      }
      return [];
    });
  });
  use.mockRestore();
});

function isRouter(value: unknown): value is Router {
  return typeof value === "function" && "stack" in value;
}

function routesOf(prefix: string, stack: Layer[]): string[] {
  return stack.flatMap(({ route, handle }) => {
    if (route === undefined) {
      // Its path is unknown, so its endpoints would be skipped silently.
      if (isRouter(handle)) {
        throw new Error(`Nested router in "${prefix}": extend this test`);
      }
      return [];
    }
    const path = `${prefix}${route.path}`
      .replace(/(?<=.)\/$/, "")
      .replace(/:(\w+)/g, "{$1}");
    return route.stack.map(({ method }) => `${method ?? "all"} ${path}`);
  });
}

describe("docs/openapi.yaml", () => {
  it("is valid OpenAPI 3", async () => {
    const description = await SwaggerParser.validate(DESCRIPTION_FILE);

    expect(description).toHaveProperty(
      "openapi",
      expect.stringMatching(/^3\./),
    );
  });

  it("has the same endpoints as the API", async () => {
    const { paths } = (await SwaggerParser.parse(DESCRIPTION_FILE)) as {
      paths: Record<string, object>;
    };
    const described = Object.entries(paths).flatMap(([path, item]) =>
      Object.keys(item)
        .filter((key) => HTTP_METHODS.includes(key))
        .map((method) => `${method} ${path}`),
    );
    const direct = app.router.stack.filter(({ route }) => route !== undefined);
    const actual = new Set([
      ...routesOf("", direct),
      ...mounts.flatMap(({ path, stack }) => routesOf(path, stack)),
    ]);

    expect(described.sort()).toEqual([...actual].sort());
  });
});

describe("GET /docs", () => {
  it("shows the page without a session", async () => {
    const res = await request(app).get("/docs").redirects(1);

    expect(res.status).toBe(200);
    expect(res.text).toContain('id="swagger-ui"');
  });

  it("loads the description from an address that exists", async () => {
    const script = await request(app).get("/docs/swagger-ui-init.js");
    const url = /"swaggerUrl": "(.+)"/.exec(script.text)?.[1] ?? "";

    const { pathname } = new URL(url, "http://localhost/docs/");
    const res = await request(app).get(pathname);

    expect(pathname).toBe("/docs/openapi.yaml");
    expect(res.status).toBe(200);
  });
});

describe("GET /docs/index.html", () => {
  it("does not show the sample page of Swagger UI", async () => {
    const res = await request(app).get("/docs/index.html");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Route not found" });
  });
});

describe("GET /docs/openapi.yaml", () => {
  it("returns the file from the repository without a session", async () => {
    const res = await request(app).get("/docs/openapi.yaml");

    expect(res.status).toBe(200);
    expect(res.text).toBe(await readFile(DESCRIPTION_FILE, "utf8"));
  });
});
