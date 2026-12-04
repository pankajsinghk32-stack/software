import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Next.js Middleware for route protection and role-based access control.
 *
 * TODO (Authentication & RBAC step):
 * - Inspect the Auth.js session token on protected dashboard routes (`/student`, `/lecturer`, `/admin`).
 * - Redirect unauthenticated users to `/login`.
 * - Enforce role-based access so students, lecturers, and admins only access their respective dashboards.
 */
export function middleware(request: NextRequest) {
  // Placeholder pass-through while authentication is not yet enabled.
  void request;
  return NextResponse.next();
}

export const config = {
  matcher: ["/student/:path*", "/lecturer/:path*", "/admin/:path*"],
};
