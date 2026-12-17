// In-memory stand-in for Postgres. Every row carries tenantId, and the only
// way to read is through forTenant(), which plays the role that row-level
// security plays in production (see db/001_rls.sql and docs/tenancy.md).

export interface Suite { id: string; tenantId: string; name: string; city: string }
export interface Guest { id: string; tenantId: string; firstName: string; lastName: string; email: string; phone: string }
export interface Booking {
  id: string;
  tenantId: string;
  ref: string;
  suiteId: string;
  guestId: string;
  checkIn: string;
  checkOut: string;
  status: "confirmed" | "checked-in" | "cancelled";
}

interface Tables { suites: Suite[]; guests: Guest[]; bookings: Booking[] }

export const TENANT_A = "krosby-liege";
export const TENANT_B = "harbour-stays"; // a white-label brand on the same platform

const db: Tables = {
  suites: [
    { id: "ste_a1", tenantId: TENANT_A, name: "Suite Meuse", city: "Liège" },
    { id: "ste_b1", tenantId: TENANT_B, name: "Harbour Loft", city: "Antwerp" },
  ],
  guests: [
    { id: "gst_a1", tenantId: TENANT_A, firstName: "Claire", lastName: "Dubois", email: "claire@example.be", phone: "+32 470 00 00 01" },
    { id: "gst_b1", tenantId: TENANT_B, firstName: "Pieter", lastName: "Janssens", email: "pieter@example.be", phone: "+32 470 00 00 02" },
  ],
  bookings: [
    // Booking refs are unique per tenant only: KRB-1001 exists in both tenants.
    { id: "bkg_a1", tenantId: TENANT_A, ref: "KRB-1001", suiteId: "ste_a1", guestId: "gst_a1", checkIn: "2027-01-08", checkOut: "2027-01-11", status: "confirmed" },
    { id: "bkg_a2", tenantId: TENANT_A, ref: "KRB-2002", suiteId: "ste_a1", guestId: "gst_a1", checkIn: "2027-02-14", checkOut: "2027-02-16", status: "confirmed" },
    { id: "bkg_b1", tenantId: TENANT_B, ref: "KRB-1001", suiteId: "ste_b1", guestId: "gst_b1", checkIn: "2027-01-09", checkOut: "2027-01-10", status: "confirmed" },
  ],
};

export function forTenant(tenantId: string) {
  const scoped = <K extends keyof Tables>(table: K): Tables[K] =>
    db[table].filter((row) => row.tenantId === tenantId) as Tables[K];
  return {
    suites: () => scoped("suites"),
    guests: () => scoped("guests"),
    bookings: () => scoped("bookings"),
  };
}

/** Fixture ids for tests. Tenant A objects that tenant B must never see. */
export const seed = {
  suiteA: "ste_a1",
  guestA: "gst_a1",
  bookingA: "bkg_a1",
  bookingRefOnlyInA: "KRB-2002",
  sharedRef: "KRB-1001",
};
