import { seed } from "../store.ts";

// Every tenant route is listed here with a probe: a URL that points at a
// tenant A object. tests/acceptance/tenancy.test.ts calls each probe as
// tenant B and requires a 404. A route that is not listed fails the build.

export interface TenantRoute {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  path: string; // as declared on the router, without the /api prefix
  probe: string; // full URL to a tenant A object
}

export const tenantRoutes: TenantRoute[] = [
  { method: "GET", path: "/suites/:id", probe: `/api/suites/${seed.suiteA}` },
  {
    method: "GET",
    path: "/suites/:id/availability",
    probe: `/api/suites/${seed.suiteA}/availability?from=2027-01-11&to=2027-01-13`,
  },
  { method: "GET", path: "/guests/:id", probe: `/api/guests/${seed.guestA}` },
  {
    method: "GET",
    path: "/bookings/lookup",
    probe: `/api/bookings/lookup?ref=${seed.bookingRefOnlyInA}&lastName=Dubois`,
  },
  { method: "GET", path: "/bookings/:id", probe: `/api/bookings/${seed.bookingA}` },
];
