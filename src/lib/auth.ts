import { NextResponse } from "next/server";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "STAFF";
}

export type AdminAuthResult =
  | { authorized: true; user: AdminUser }
  | { authorized: false; response: NextResponse };

/**
 * Auth guard stub for CMS API routes.
 * Keeps /cms open during local development while the CRM developer builds NextAuth.
 * Replace the body with `getServerSession(authOptions)` and role === "ADMIN" check
 * once NextAuth is wired up.
 */
export async function requireAdmin(): Promise<AdminAuthResult> {
  return {
    authorized: true,
    user: {
      id: "admin-dev",
      name: "Admin (Sonnet)",
      email: "admin@travelsonnet.com",
      role: "ADMIN",
    },
  };
}
