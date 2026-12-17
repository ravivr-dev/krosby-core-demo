import { Router } from "express";
import { requireAuth, tenantOf } from "../auth.ts";
import { isAvailable, isRealDate } from "../availability.ts";
import { can } from "../permissions.ts";
import { forTenant } from "../store.ts";
import { log } from "../log.ts";

export const api = Router();
api.use(requireAuth);

// Pattern for every tenant route: tenant from token, permission check,
// read through forTenant(), 404 (never 403) for objects outside the tenant.

api.get("/suites/:id", (req, res) => {
  if (!can(req.auth!, "suite:read")) return void res.status(403).json({ error: "forbidden" });
  const suite = forTenant(tenantOf(req)).suites().find((s) => s.id === req.params.id);
  if (!suite) return void res.status(404).json({ error: "not_found" });
  res.json({ id: suite.id, name: suite.name, city: suite.city });
});

api.get("/suites/:id/availability", (req, res) => {
  if (!can(req.auth!, "suite:read") || !can(req.auth!, "booking:read"))
    return void res.status(403).json({ error: "forbidden" });
  const { from, to } = req.query;
  if (!isRealDate(from) || !isRealDate(to) || from >= to)
    return void res.status(400).json({ error: "invalid_dates" });
  const tenant = forTenant(tenantOf(req));
  const suite = tenant.suites().find((s) => s.id === req.params.id);
  if (!suite) return void res.status(404).json({ error: "not_found" });
  res.json({ suiteId: suite.id, from, to, available: isAvailable(tenant.bookings(), suite.id, from, to) });
});

api.get("/guests/:id", (req, res) => {
  if (!can(req.auth!, "guest:read")) return void res.status(403).json({ error: "forbidden" });
  const tenantId = tenantOf(req);
  const guest = forTenant(tenantId).guests().find((g) => g.id === req.params.id);
  if (!guest) return void res.status(404).json({ error: "not_found" });
  log({ event: "guest.read", tenantId, guestId: guest.id });
  res.json({
    id: guest.id,
    firstName: guest.firstName,
    lastName: guest.lastName,
    email: guest.email,
    phone: guest.phone,
  });
});

const isFilled = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";
const normaliseName = (name: string) => name.trim().toLowerCase();

// Must stay above /bookings/:id, which would otherwise read "lookup" as an id.
api.get("/bookings/lookup", (req, res) => {
  if (!can(req.auth!, "booking:read") || !can(req.auth!, "suite:read"))
    return void res.status(403).json({ error: "forbidden" });
  const { ref, lastName } = req.query;
  if (!isFilled(ref) || !isFilled(lastName)) return void res.status(400).json({ error: "invalid_query" });
  const tenantId = tenantOf(req);
  const tenant = forTenant(tenantId);
  const booking = tenant.bookings().find((b) => b.ref === ref);
  const guest = tenant.guests().find((g) => g.id === booking?.guestId);
  const suite = tenant.suites().find((s) => s.id === booking?.suiteId);
  const found = booking && suite && guest && normaliseName(guest.lastName) === normaliseName(lastName);
  log({
    event: "booking.lookup",
    tenantId,
    ...(booking && { bookingId: booking.id }),
    outcome: found ? "found" : "not_found",
  });
  if (!found) return void res.status(404).json({ error: "not_found" });
  res.json({
    ref: booking.ref,
    suite: suite.name,
    checkIn: booking.checkIn,
    checkOut: booking.checkOut,
    status: booking.status,
  });
});

api.get("/bookings/:id", (req, res) => {
  if (!can(req.auth!, "booking:read")) return void res.status(403).json({ error: "forbidden" });
  const booking = forTenant(tenantOf(req)).bookings().find((b) => b.id === req.params.id);
  if (!booking) return void res.status(404).json({ error: "not_found" });
  res.json({
    id: booking.id,
    ref: booking.ref,
    suiteId: booking.suiteId,
    guestId: booking.guestId,
    checkIn: booking.checkIn,
    checkOut: booking.checkOut,
    status: booking.status,
  });
});
