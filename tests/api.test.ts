import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.ts";
import { logs } from "../src/log.ts";
import { seed } from "../src/store.ts";
import { asA } from "./helpers.ts";

const app = createApp();

describe("guests", () => {
  it("the receptionist agent cannot browse guest records", async () => {
    const res = await request(app).get(`/api/guests/${seed.guestA}`).set("authorization", asA("receptionist-agent"));
    expect(res.status).toBe(403);
  });

  it("logs the read without personal data", async () => {
    await request(app).get(`/api/guests/${seed.guestA}`).set("authorization", asA());
    expect(JSON.stringify(logs)).not.toMatch(/Dubois|Claire|claire@|\+32/);
  });
});
