import type { Booking } from "./store.ts";

/** True only for a real calendar date written as YYYY-MM-DD (2027-02-30 is not one). */
export function isRealDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/**
 * True when no booking for the suite overlaps the stay. Check-out day is free, so a stay may start
 * on it. YYYY-MM-DD strings sort in date order, so they compare directly.
 */
export function isAvailable(
  bookings: Pick<Booking, "suiteId" | "checkIn" | "checkOut" | "status">[],
  suiteId: string,
  from: string,
  to: string,
): boolean {
  return !bookings.some(
    (b) => b.suiteId === suiteId && b.status !== "cancelled" && b.checkIn < to && from < b.checkOut,
  );
}
