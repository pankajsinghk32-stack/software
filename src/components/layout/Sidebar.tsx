"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  BookMarked,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  FilePlus2,
  FileUp,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types";

export interface SidebarNavItem {
  label: string;
  href: string;
  icon:
    | "dashboard"
    | "assignments"
    | "deadlines"
    | "upload"
    | "create"
    | "modules"
    | "submissions"
    | "feedback"
    | "profile"
    | "users";
}

export interface SidebarProps {
  role: UserRole;
  isOpen?: boolean;
  onClose?: () => void;
  userName?: string | null;
  userEmail?: string | null;
}

const iconMap = {
  dashboard: LayoutDashboard,
  assignments: BookOpen,
  deadlines: CalendarClock,
  upload: FileUp,
  create: FilePlus2,
  modules: BookMarked,
  submissions: ClipboardCheck,
  feedback: MessageSquareText,
  profile: UserCircle,
  users: Users,
};

const roleNavItems: Record<UserRole, SidebarNavItem[]> = {
  STUDENT: [
    { label: "Dashboard", href: "/student", icon: "dashboard" },
    { label: "My Modules", href: "/student/modules", icon: "modules" },
    { label: "All Assignments", href: "/student/assignments", icon: "assignments" },
    { label: "My Submissions", href: "/student/submissions", icon: "upload" },
    { label: "Upcoming Deadlines", href: "/student/deadlines", icon: "deadlines" },
    { label: "Feedback", href: "/student/feedback", icon: "feedback" },
    { label: "My Profile", href: "/student/profile", icon: "profile" },
  ],
  LECTURER: [
    { label: "Dashboard", href: "/lecturer", icon: "dashboard" },
    { label: "My Assignments", href: "/lecturer/assignments", icon: "assignments" },
    { label: "Create Assignment", href: "/lecturer/assignments/new", icon: "create" },
    { label: "My Modules", href: "/lecturer/modules", icon: "modules" },
    { label: "Submissions", href: "/lecturer/submissions", icon: "submissions" },
    { label: "Feedback", href: "/lecturer/feedback", icon: "feedback" },
    { label: "Deadlines", href: "/lecturer/deadlines", icon: "deadlines" },
    { label: "Profile", href: "/lecturer/profile", icon: "profile" },
  ],
  ADMIN: [
    { label: "Overview", href: "/admin", icon: "dashboard" },
    { label: "User Accounts", href: "/admin#users", icon: "users" },
    { label: "Assign Modules", href: "/admin#modules", icon: "modules" },
  ],
};

const roleLabels: Record<UserRole, string> = {
  STUDENT: "Student Workspace",
  LECTURER: "Lecturer Workspace",
  ADMIN: "Administrator Console",
};

export function Sidebar({
  role,
  isOpen = false,
  onClose,
  userName,
  userEmail,
}: SidebarProps) {
  const pathname = usePathname();
  const items = roleNavItems[role];
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await signOut({ redirectTo: "/login" });
    } finally {
      setIsLoggingOut(false);
    }
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="mb-4 flex items-center justify-between px-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {roleLabels[role]}
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sidebar"
              className="rounded-md p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <nav className="space-y-1" aria-label={`${role.toLowerCase()} navigation`}>
          {items.map((item) => {
            const Icon = iconMap[item.icon];
            const baseHref = item.href.split("#")[0];
            const isExactHome =
              baseHref === "/student" || baseHref === "/lecturer" || baseHref === "/admin";
            const isActive = item.href.includes("#")
              ? false
              : isExactHome
                ? pathname === baseHref
                : baseHref === "/lecturer/assignments"
                  ? pathname === baseHref ||
                    (pathname.startsWith(`${baseHref}/`) &&
                      pathname !== "/lecturer/assignments/new")
                  : pathname === baseHref || pathname.startsWith(`${baseHref}/`);

            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
        <div>
          <p className="truncate text-xs font-semibold text-slate-800">
            {userName || "Authenticated Session"}
          </p>
          {userEmail && (
            <p className="truncate text-xs text-slate-500">{userEmail}</p>
          )}
        </div>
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
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        {navContent}
      </aside>

      {/* Mobile slide-over sidebar */}
      {isOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 max-w-[80vw] bg-white shadow-xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
