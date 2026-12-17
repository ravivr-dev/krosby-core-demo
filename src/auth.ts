import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

// Demo stand-in for a verified OIDC token. In production the token comes from
// the identity provider and is verified against its JWKS. The rule is the same:
// the tenant comes from the verified token, never from the request.

export type Role = "owner" | "staff" | "receptionist-agent";
export interface AuthContext {
  userId: string;
  tenantId: string;
  role: Role;
}

const SECRET = process.env.AUTH_SECRET ?? "demo-only-secret";

function sign(payload: string): string {
  return createHmac("sha256", SECRET).update(payload).digest("base64url");
}

export function issueToken(ctx: AuthContext): string {
  const payload = Buffer.from(JSON.stringify(ctx)).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifyToken(token: string): AuthContext | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  return JSON.parse(Buffer.from(payload, "base64url").toString()) as AuthContext;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.header("authorization") ?? "";
  const ctx = verifyToken(header.replace(/^Bearer /, ""));
  if (!ctx) {
    res.status(401).json({ error: "unauthorised" });
    return;
  }
  req.auth = ctx;
  next();
}

/** The only way a route gets the tenant. */
export function tenantOf(req: Request): string {
  if (!req.auth) throw new Error("requireAuth must run first");
  return req.auth.tenantId;
}
