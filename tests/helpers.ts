import { issueToken, type Role } from "../src/auth.ts";
import { TENANT_A, TENANT_B } from "../src/store.ts";

export const bearer = (tenantId: string, role: Role = "staff") =>
  `Bearer ${issueToken({ userId: `usr_${tenantId}`, tenantId, role })}`;

export const asA = (role?: Role) => bearer(TENANT_A, role);
export const asB = (role?: Role) => bearer(TENANT_B, role);
