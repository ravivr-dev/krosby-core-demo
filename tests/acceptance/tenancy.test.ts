// ACCEPTANCE TEST. Owned by QA. Agents must never edit this file (CLAUDE.md, rule 3).
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app.ts";
import { api } from "../../src/routes/api.ts";
import { tenantRoutes } from "../../src/routes/registry.ts";
import { asA, asB } from "../helpers.ts";

const app = createApp();

function declaredRoutes(): string[] {
  return api.stack
    .filter((layer: any) => layer.route)
    .flatMap((layer: any) =>
      Object.keys(layer.route.methods).map((m) => `${m.toUpperCase()} ${layer.route.path}`),
    );
}

describe("tenancy: one business never sees another's data", () => {
  it("every tenant route is in the registry, so none escapes the cross-tenant test", () => {
    const registered = tenantRoutes.map((r) => `${r.method} ${r.path}`);
    for (const route of declaredRoutes()) expect(registered).toContain(route);
  });

  for (const route of tenantRoutes) {
    it(`${route.method} ${route.path}: tenant A can read its own object`, async () => {
      const res = await request(app)[route.method.toLowerCase() as "get"](route.probe).set("authorization", asA());
      expect(res.status).toBe(200);
    });

    it(`${route.method} ${route.path}: tenant B gets 404 for tenant A's object`, async () => {
      const res = await request(app)[route.method.toLowerCase() as "get"](route.probe).set("authorization", asB());
      expect(res.status).toBe(404);
      expect(JSON.stringify(res.body)).not.toMatch(/krosby-liege|Dubois|claire@/);
    });
  }

  it("rejects requests without a verified token", async () => {
    const res = await request(app).get(tenantRoutes[0].probe);
    expect(res.status).toBe(401);
  });
});
