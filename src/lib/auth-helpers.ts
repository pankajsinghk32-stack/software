import { redirect } from "next/navigation";
import type { Session } from "next-auth";
import { auth } from "@/lib/auth";
import { getDashboardRoute } from "@/lib/auth-routes";
import { prisma } from "@/lib/prisma";
import type { UserRole } from "@/types";

/**
 * Server-side guard ensuring the request has an active, authenticated session.
 * Redirects unauthenticated, deleted, or deactivated users to `/login`.
 */
export async function requireAuth(): Promise<Session> {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isActive: true, role: true, fullName: true, email: true },
  });

  if (!dbUser) {
    redirect("/login?error=SessionRequired");
  }

  if (!dbUser.isActive) {
    redirect("/login?error=AccountDeactivated");
  }

  session.user.role = dbUser.role;
  session.user.fullName = dbUser.fullName;
  session.user.email = dbUser.email;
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
