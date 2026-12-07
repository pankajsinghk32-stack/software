import { redirect } from "next/navigation";
import type { Session } from "next-auth";
import { auth } from "@/lib/auth";
import { getDashboardRoute } from "@/lib/auth-routes";
import type { UserRole } from "@/types";

/**
 * Server-side guard ensuring the request has an authenticated session.
 * Redirects unauthenticated users to `/login`.
 */
export async function requireAuth(): Promise<Session> {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  return session;
}

/**
 * Server-side RBAC guard for Server Components.
 * Redirects unauthenticated users to `/login`, and redirects authenticated users
 * whose role is not permitted to their own role-specific dashboard.
 */
export async function requireRole(
  allowedRoles: UserRole | UserRole[],
): Promise<Session> {
  const session = await requireAuth();
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

  if (!roles.includes(session.user.role)) {
    redirect(getDashboardRoute(session.user.role));
  }

  return session;
}
