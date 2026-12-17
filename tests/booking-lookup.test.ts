import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.ts";
import { logs } from "../src/log.ts";
import * as permissions from "../src/permissions.ts";
import { seed, TENANT_A, TENANT_B } from "../src/store.ts";
import { asA, asB } from "./helpers.ts";

// Every real role has both permissions, so the 403 tests override can().
vi.mock("../src/permissions.ts", { spy: true });
beforeEach(() => void (logs.length = 0));
afterEach(() => void vi.mocked(permissions.can).mockReset());

const app = createApp();

const get = (query: Record<string, string | string[]>, auth = asA()) =>
  request(app).get("/api/bookings/lookup").query(query).set("authorization", auth);

const bookingA = { ref: "KRB-1001", suite: "Suite Meuse", checkIn: "2027-01-08", checkOut: "2027-01-11", status: "confirmed" };
const bookingB = { ref: "KRB-1001", suite: "Harbour Loft", checkIn: "2027-01-09", checkOut: "2027-01-10", status: "confirmed" };

describe("GET /api/bookings/lookup", () => {
  it.each(["Dubois", "dubois", "  dUBOIS "])("finds the booking for last name '%s' and returns only the five fields", async (lastName) => {
    const res = await get({ ref: seed.sharedRef, lastName });
    expect(res.status).toBe(200);
    expect(res.body).toEqual(bookingA);
  });

  it("a ref shared by two tenants gives each tenant its own booking", async () => {
    expect((await get({ ref: seed.sharedRef, lastName: "Dubois" })).body).toEqual(bookingA);
    expect((await get({ ref: seed.sharedRef, lastName: "Janssens" }, asB())).body).toEqual(bookingB);
    expect((await get({ ref: seed.sharedRef, lastName: "Dubois" }, asB())).status).toBe(404);
  });

  it.each([
    ["a ref that exists only in another tenant", seed.bookingRefOnlyInA, "Dubois"],
    ["a ref that does not exist", "KRB-9999", "Dubois"],
    ["a wrong last name", seed.sharedRef, "Peeters"],
  ])("returns the same 404 for %s", async (_name, ref, lastName) => {
    const res = await get({ ref, lastName }, asB());
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "not_found" });
  });

  it("ignores a tenantId query parameter", async () => {
    const own = await get({ ref: seed.sharedRef, lastName: "Dubois", tenantId: TENANT_B });
    expect(own.body).toEqual(bookingA);
    const other = await get({ ref: seed.bookingRefOnlyInA, lastName: "Dubois", tenantId: TENANT_A }, asB());
    expect(other.status).toBe(404);
  });

  it.each(["owner", "staff", "receptionist-agent"] as const)("is allowed for %s", async (role) => {
    expect((await get({ ref: seed.sharedRef, lastName: "Dubois" }, asA(role))).status).toBe(200);
  });

  it.each(["booking:read", "suite:read"] as const)("returns 403 without %s", async (missing) => {
    vi.mocked(permissions.can).mockImplementation((_auth, action) => action !== missing);
    expect((await get({ ref: seed.sharedRef, lastName: "Dubois" })).status).toBe(403);
  });

  it.each<[string, Record<string, string | string[]>]>([
    ["missing ref", { lastName: "Dubois" }],
    ["missing lastName", { ref: "KRB-1001" }],
    ["blank ref", { ref: " ", lastName: "Dubois" }],
    ["blank lastName", { ref: "KRB-1001", lastName: " " }],
    ["repeated ref", { ref: ["KRB-1001", "KRB-2002"], lastName: "Dubois" }],
    ["repeated lastName", { ref: "KRB-1001", lastName: ["Dubois", "Janssens"] }],
  ])("returns 400 for %s", async (_name, query) => {
    expect((await get(query)).status).toBe(400);
  });

  // toEqual on the whole log also proves that no name or ref is in it.
  it.each([
    ["a match", "KRB-1001", "Dubois", { bookingId: seed.bookingA, outcome: "found" }],
    ["a wrong last name", "KRB-1001", "Peeters", { bookingId: seed.bookingA, outcome: "not_found" }],
    ["an unknown ref", "KRB-9999", "Dubois", { outcome: "not_found" }],
  ])("logs %s with ids and outcome only", async (_name, ref, lastName, expected) => {
    await get({ ref, lastName });
    expect(logs).toEqual([{ event: "booking.lookup", tenantId: TENANT_A, ...expected }]);
  });
});
