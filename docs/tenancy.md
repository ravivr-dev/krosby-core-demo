# Tenancy

One business never sees another's data. Enforced three times:

1. **Token.** The tenant comes from the verified login token (`tenantOf(req)`), never from
   the request.
2. **Permission check.** Every route calls `can(user, action)` (OpenFGA in production, per object).
3. **Row-level security.** Every row carries `tenant_id`; Postgres RLS enforces it and the
   app role cannot bypass it (`db/001_rls.sql`). In this demo, `forTenant()` plays that role.

The build proves it: `tests/acceptance/tenancy.test.ts` calls every route in
`src/routes/registry.ts` as tenant B against a tenant A object and requires 404. A route
missing from the registry fails the build.

## Endpoints

| Route | Who | Notes |
|---|---|---|
| `GET /api/suites/:id` | all roles | |
| `GET /api/suites/:id/availability?from=&to=` | all roles | needs `suite:read` and `booking:read`; `from` is check-in, `to` is check-out (`YYYY-MM-DD`), check-out day is free; returns only `suiteId`, `from`, `to`, `available`; 400 for invalid dates |
| `GET /api/guests/:id` | owner, staff | not the receptionist agent; returns only `id`, `firstName`, `lastName`, `email`, `phone` |
| `GET /api/bookings/lookup?ref=&lastName=` | all roles | needs `booking:read` and `suite:read`; `ref` matches exactly, `lastName` ignores case and surrounding spaces; returns only `ref`, `suite` (name), `checkIn`, `checkOut`, `status`; 400 if either is missing; same 404 for an unknown ref, another tenant's ref or a wrong last name; logged as `booking.lookup` with booking id and outcome |
| `GET /api/bookings/:id` | all roles | returns only `id`, `ref`, `suiteId`, `guestId`, `checkIn`, `checkOut`, `status` |
