import { NextResponse } from "next/server";
import { requireCrmAdmin } from "@/lib/crmAuth";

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
 * Shared Admin guard for all CMS API routes.
 * Enforces the unified PostgreSQL + signed-cookie session with role === "ADMIN".
 */
export async function requireAdmin(): Promise<AdminAuthResult> {
  const auth = await requireCrmAdmin();
  if (!auth.authorized) {
    return auth;
  }
  return {
    authorized: true,
    user: {
      id: auth.user.id,
      name: auth.user.name,
      email: auth.user.email,
      role: auth.user.role,
    },
  };
}
