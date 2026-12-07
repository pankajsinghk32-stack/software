import type { UserRole } from "@/types";

export const ROLE_DASHBOARD_MAP: Record<UserRole, string> = {
  STUDENT: "/student",
  LECTURER: "/lecturer",
  ADMIN: "/admin",
};

/**
 * Returns the canonical dashboard path for a given user role.
 */
export function getDashboardRoute(role: UserRole): string {
  return ROLE_DASHBOARD_MAP[role];
}

/**
 * Validates that a callbackUrl is a safe relative path belonging to the user's role dashboard.
 * Prevents open redirects and cross-role redirect bounces.
 */
export function isSafeRoleCallbackUrl(
  callbackUrl: string | null | undefined,
  role: UserRole,
): callbackUrl is string {
  if (!callbackUrl || !callbackUrl.startsWith("/") || callbackUrl.startsWith("//")) {
    return false;
  }
  const roleBase = getDashboardRoute(role);
  return callbackUrl === roleBase || callbackUrl.startsWith(`${roleBase}/`);
}
