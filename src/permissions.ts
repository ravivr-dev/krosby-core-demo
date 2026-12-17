import type { AuthContext, Role } from "./auth.ts";

export type Action = "suite:read" | "guest:read" | "booking:read";

const grants: Record<Role, Action[]> = {
  owner: ["suite:read", "guest:read", "booking:read"],
  staff: ["suite:read", "guest:read", "booking:read"],
  // The AI receptionist can look up bookings but not browse guest records.
  "receptionist-agent": ["suite:read", "booking:read"],
};

// Demo stand-in for the per-object check (OpenFGA in production).
export function can(auth: AuthContext, action: Action): boolean {
  return grants[auth.role].includes(action);
}
