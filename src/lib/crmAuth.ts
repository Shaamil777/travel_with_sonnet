import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import type { CrmUserRole } from "@/lib/crmConstants";

export const CRM_SESSION_COOKIE = "tws_crm_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface AuthenticatedCrmUser {
  id: string;
  name: string;
  email: string;
  role: CrmUserRole;
  status: "ACTIVE" | "INACTIVE" | "DELETED";
}

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("Missing AUTH_SECRET or NEXTAUTH_SECRET in production environment.");
  }
  return "tws-dev-fallback-secret";
}

interface SessionPayload {
  userId: string;
  role: CrmUserRole;
  exp: number;
}

export function signSessionToken(userId: string, role: CrmUserRole): string {
  const payload: SessionPayload = {
    userId,
    role,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(
  token: string,
  options: { skipExpiryCheck?: boolean } = {},
): SessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SessionPayload;
    if (!parsed.userId || !parsed.exp) {
      return null;
    }
    if (!options.skipExpiryCheck && parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function getCurrentCrmUser(): Promise<AuthenticatedCrmUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(CRM_SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = verifySessionToken(token, { skipExpiryCheck: true });
  if (!payload) return null;

  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, name: true, email: true, role: true, status: true },
    });
    if (!user || user.status !== "ACTIVE") {
      return null;
    }
    if (payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return user;
  } catch {
    return null;
  }
}

export async function requireCrmUser(): Promise<
  | { authorized: true; user: AuthenticatedCrmUser }
  | { authorized: false; response: NextResponse }
> {
  const user = await getCurrentCrmUser();
  if (!user) {
    return {
      authorized: false,
      response: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    };
  }
  return { authorized: true, user };
}

export async function requireCrmAdmin(): Promise<
  | { authorized: true; user: AuthenticatedCrmUser }
  | { authorized: false; response: NextResponse }
> {
  const auth = await requireCrmUser();
  if (!auth.authorized) return auth;
  if (auth.user.role !== "ADMIN") {
    return {
      authorized: false,
      response: NextResponse.json({ error: "Admin access required" }, { status: 403 }),
    };
  }
  return auth;
}

export function canAccessLead(
  user: AuthenticatedCrmUser,
  lead: { assignedToUserId: string | null },
): boolean {
  if (user.role === "ADMIN") return true;
  return lead.assignedToUserId === user.id;
}

export function attachSessionCookie(res: NextResponse, token: string): NextResponse {
  res.cookies.set(CRM_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return res;
}

export function clearSessionCookie(res: NextResponse): NextResponse {
  res.cookies.set(CRM_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
