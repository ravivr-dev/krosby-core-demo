import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.ts";
import { isAvailable } from "../src/availability.ts";
import * as permissions from "../src/permissions.ts";
import { seed, TENANT_A, TENANT_B, type Booking } from "../src/store.ts";
import { asA, asB } from "./helpers.ts";

// Every real role has both permissions, so the 403 tests override can().
vi.mock("../src/permissions.ts", { spy: true });
afterEach(() => void vi.mocked(permissions.can).mockReset());

const app = createApp();

// Seed bookings on suite A: 2027-01-08 to 2027-01-11 and 2027-02-14 to 2027-02-16.
const get = (query: Record<string, string | string[]>, auth = asA(), suiteId = seed.suiteA) =>
  request(app).get(`/api/suites/${suiteId}/availability`).query(query).set("authorization", auth);

describe("overlap rule", () => {
  const booking = (status: Booking["status"]) => ({ suiteId: "ste_1", checkIn: "2027-03-10", checkOut: "2027-03-15", status });

  it.each([
    ["overlaps the start", "2027-03-08", "2027-03-11", false],
    ["overlaps the end", "2027-03-14", "2027-03-17", false],
    ["falls inside", "2027-03-11", "2027-03-12", false],
    ["encloses the booking", "2027-03-01", "2027-03-31", false],
    ["starts on check-out day", "2027-03-15", "2027-03-17", true],
    ["ends on check-in day", "2027-03-08", "2027-03-10", true],
  ])("a stay that %s", (_name, from, to, expected) => {
    expect(isAvailable([booking("confirmed")], "ste_1", from, to)).toBe(expected);
  });

  it.each([
    ["confirmed", false],
    ["checked-in", false],
    ["cancelled", true],
  ] as const)("a %s booking gives available: %s", (status, expected) => {
    expect(isAvailable([booking(status)], "ste_1", "2027-03-10", "2027-03-15")).toBe(expected);
  });

  it("another suite's booking does not block", () => {
    expect(isAvailable([booking("confirmed")], "ste_2", "2027-03-10", "2027-03-15")).toBe(true);
  });
});

describe("GET /api/suites/:id/availability", () => {
  it.each([
    ["overlapping a booking", "2027-01-10", "2027-01-13", false],
    ["on free dates", "2027-01-20", "2027-01-22", true],
    ["starting on a check-out day", "2027-01-11", "2027-01-13", true],
    ["ending on a check-in day", "2027-01-06", "2027-01-08", true],
  ])("a stay %s returns only the four fields", async (_name, from, to, available) => {
    const res = await get({ from, to });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ suiteId: seed.suiteA, from, to, available });
  });

  it("another tenant's booking does not block", async () => {
    const res = await get({ from: "2027-02-14", to: "2027-02-16" }, asB(), "ste_b1");
    expect(res.body.available).toBe(true);
  });

  it("a suite in another tenant looks the same as one that does not exist", async () => {
    const dates = { from: "2027-01-11", to: "2027-01-13" };
    const other = await get(dates, asB());
    const unknown = await get(dates, asB(), "ste_nope");
    expect(other.status).toBe(404);
    expect(unknown.status).toBe(404);
    expect(other.body).toEqual(unknown.body);
  });

  it("ignores a tenantId query parameter", async () => {
    const dates = { from: "2027-01-08", to: "2027-01-11" };
    const own = await get({ ...dates, tenantId: TENANT_B });
    expect(own.status).toBe(200);
    expect(own.body.available).toBe(false);
    expect((await get({ ...dates, tenantId: TENANT_A }, asB())).status).toBe(404);
  });

  it.each(["owner", "staff", "receptionist-agent"] as const)("is allowed for %s", async (role) => {
    expect((await get({ from: "2027-01-11", to: "2027-01-13" }, asA(role))).status).toBe(200);
  });

  it.each(["suite:read", "booking:read"] as const)("returns 403 without %s", async (missing) => {
    vi.mocked(permissions.can).mockImplementation((_auth, action) => action !== missing);
    expect((await get({ from: "2027-01-11", to: "2027-01-13" })).status).toBe(403);
  });

  it.each<[string, Record<string, string | string[]>]>([
    ["missing from", { to: "2027-01-13" }],
    ["missing to", { from: "2027-01-11" }],
    ["wrong format", { from: "11-01-2027", to: "2027-01-13" }],
    ["a time part", { from: "2027-01-11T00:00:00Z", to: "2027-01-13" }],
    ["a day that does not exist", { from: "2027-02-30", to: "2027-03-02" }],
    ["a month that does not exist", { from: "2027-01-11", to: "2027-13-01" }],
    ["a repeated parameter", { from: ["2027-01-11", "2027-01-12"], to: "2027-01-13" }],
    ["from equal to to", { from: "2027-01-11", to: "2027-01-11" }],
    ["from after to", { from: "2027-01-13", to: "2027-01-11" }],
  ])("returns 400 for %s", async (_name, query) => {
    expect((await get(query)).status).toBe(400);
  });
});
