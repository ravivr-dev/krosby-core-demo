import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.ts";
import { logs } from "../src/log.ts";
import { seed } from "../src/store.ts";
import { asA } from "./helpers.ts";

const app = createApp();

describe("guests", () => {
  it("returns only the needed guest fields, without tenantId", async () => {
    const res = await request(app).get(`/api/guests/${seed.guestA}`).set("authorization", asA());
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: seed.guestA,
      firstName: "Claire",
      lastName: "Dubois",
      email: "claire@example.be",
      phone: "+32 470 00 00 01",
    });
    expect(res.body).not.toHaveProperty("tenantId");
  });

  it("the receptionist agent cannot browse guest records", async () => {
    const res = await request(app).get(`/api/guests/${seed.guestA}`).set("authorization", asA("receptionist-agent"));
    expect(res.status).toBe(403);
  });

  it("logs the read without personal data", async () => {
    await request(app).get(`/api/guests/${seed.guestA}`).set("authorization", asA());
    expect(JSON.stringify(logs)).not.toMatch(/Dubois|Claire|claire@|\+32/);
  });
});

describe("bookings", () => {
  it("returns only the needed booking fields, without tenantId", async () => {
    const res = await request(app).get(`/api/bookings/${seed.bookingA}`).set("authorization", asA());
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: seed.bookingA,
      ref: "KRB-1001",
      suiteId: "ste_a1",
      guestId: "gst_a1",
      checkIn: "2027-01-08",
      checkOut: "2027-01-11",
      status: "confirmed",
    });
    expect(res.body).not.toHaveProperty("tenantId");
  });
});
