import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth.config";
import { getDashboardRoute, ROLE_DASHBOARD_MAP } from "@/lib/auth-routes";
import type { UserRole } from "@/types";

const { auth } = NextAuth(authConfig);

const AUTH_ROUTES = ["/login", "/register"];

const PROTECTED_ROLE_PREFIXES: Array<{ prefix: string; role: UserRole }> = [
  { prefix: "/student", role: "STUDENT" },
  { prefix: "/lecturer", role: "LECTURER" },
  { prefix: "/admin", role: "ADMIN" },
];

/**
 * Next.js 16 Proxy for session-based route protection and role-based access control.
 */
export const proxy = auth((req) => {
  const { pathname, search } = req.nextUrl;
  const user = req.auth?.user;
  const hasValidRole = Boolean(user?.role && ROLE_DASHBOARD_MAP[user.role]);

  if (pathname === "/") {
    if (user && hasValidRole) {
      return NextResponse.redirect(new URL(getDashboardRoute(user.role), req.url));
    }
    return NextResponse.next();
  }

  if (AUTH_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`))) {
    if (user && hasValidRole && !req.nextUrl.searchParams.has("error")) {
      return NextResponse.redirect(new URL(getDashboardRoute(user.role), req.url));
    }
    return NextResponse.next();
  }

  const matchedProtectedRoute = PROTECTED_ROLE_PREFIXES.find(
    ({ prefix }) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (matchedProtectedRoute) {
    if (!user || !hasValidRole) {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }

    if (user.role !== matchedProtectedRoute.role) {
      return NextResponse.redirect(new URL(getDashboardRoute(user.role), req.url));
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/", "/student/:path*", "/lecturer/:path*", "/admin/:path*", "/login", "/register"],
};
