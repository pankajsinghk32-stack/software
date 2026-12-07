"use client";

import { useState } from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { GraduationCap, LogOut, Menu, X } from "lucide-react";
import { getDashboardRoute } from "@/lib/auth-routes";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types";

export interface NavbarUser {
  fullName?: string | null;
  email?: string | null;
  role?: UserRole;
}

export interface NavbarProps {
  onToggleSidebar?: () => void;
  showSidebarToggle?: boolean;
  portalLabel?: string;
  currentUser?: NavbarUser;
}

const publicLinks = [
  { href: "/student", label: "Student Portal" },
  { href: "/lecturer", label: "Lecturer Portal" },
  { href: "/admin", label: "Admin Portal" },
];

const roleDisplayNames: Record<UserRole, string> = {
  STUDENT: "Student",
  LECTURER: "Lecturer",
  ADMIN: "Admin",
};

export function Navbar({
  onToggleSidebar,
  showSidebarToggle = false,
  portalLabel,
  currentUser,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const { data: session } = useSession();

  const activeUser = currentUser ?? session?.user;
  const isAuthenticated = Boolean(activeUser?.role);
  const dashboardHref = activeUser?.role ? getDashboardRoute(activeUser.role) : "/login";

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await signOut({ redirectTo: "/login" });
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          {showSidebarToggle && onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label="Toggle navigation sidebar"
              className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          <Link
            href={isAuthenticated ? dashboardHref : "/"}
            className="flex items-center gap-2.5"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-700 text-white shadow-sm">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col">
              <span className="text-sm font-bold tracking-tight text-slate-900 sm:text-base">
                UniTrack
              </span>
              <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
                {portalLabel ?? "Academic Assignment System"}
              </span>
            </div>
          </Link>
        </div>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-6 md:flex" aria-label="Primary">
          {isAuthenticated && activeUser?.role ? (
            <Link
              href={dashboardHref}
              className="text-sm font-medium text-slate-700 transition-colors hover:text-indigo-700"
            >
              My Dashboard
            </Link>
          ) : (
            publicLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-slate-600 transition-colors hover:text-indigo-700"
              >
                {link.label}
              </Link>
            ))
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated && activeUser?.role ? (
            <>
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
                <span className="text-xs font-medium text-slate-800">
                  {activeUser.fullName || activeUser.email}
                </span>
                <Badge variant="info">{roleDisplayNames[activeUser.role]}</Badge>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleLogout}
                isLoading={isLoggingOut}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Logout
              </Button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-800"
              >
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle (when not inside dashboard sidebar mode) */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label="Toggle navigation menu"
          className={cn(
            "inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden",
            showSidebarToggle && "hidden",
          )}
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile dropdown */}
      {mobileMenuOpen && !showSidebarToggle && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <nav className="flex flex-col space-y-2" aria-label="Mobile navigation">
            {isAuthenticated && activeUser?.role ? (
              <>
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                  <span className="text-sm font-medium text-slate-800">
                    {activeUser.fullName || activeUser.email}
                  </span>
                  <Badge variant="info">{roleDisplayNames[activeUser.role]}</Badge>
                </div>
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  My Dashboard
                </Link>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  isLoading={isLoggingOut}
                  className="w-full"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Logout
                </Button>
              </>
            ) : (
              <>
                {publicLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                  >
                    {link.label}
                  </Link>
                ))}
                <div className="flex gap-2 pt-2">
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-center text-sm font-medium text-slate-700"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex-1 rounded-lg bg-indigo-700 px-3 py-2 text-center text-sm font-medium text-white"
                  >
                    Register
                  </Link>
                </div>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
