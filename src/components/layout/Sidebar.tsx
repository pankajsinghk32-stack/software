"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  FilePlus2,
  FileUp,
  LayoutDashboard,
  MessageSquareText,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types";

export interface SidebarNavItem {
  label: string;
  href: string;
  icon: "dashboard" | "assignments" | "deadlines" | "upload" | "create" | "submissions" | "feedback" | "users" | "roles" | "settings";
}

export interface SidebarProps {
  role: UserRole;
  isOpen?: boolean;
  onClose?: () => void;
}

const iconMap = {
  dashboard: LayoutDashboard,
  assignments: BookOpen,
  deadlines: CalendarClock,
  upload: FileUp,
  create: FilePlus2,
  submissions: ClipboardCheck,
  feedback: MessageSquareText,
  users: Users,
  roles: ShieldCheck,
  settings: Settings,
};

const roleNavItems: Record<UserRole, SidebarNavItem[]> = {
  STUDENT: [
    { label: "Overview", href: "/student", icon: "dashboard" },
    { label: "Assignments", href: "/student#assignments", icon: "assignments" },
    { label: "Deadlines", href: "/student#deadlines", icon: "deadlines" },
    { label: "Submissions", href: "/student#submissions", icon: "upload" },
  ],
  LECTURER: [
    { label: "Overview", href: "/lecturer", icon: "dashboard" },
    { label: "Manage Assignments", href: "/lecturer#manage", icon: "create" },
    { label: "Student Submissions", href: "/lecturer#submissions", icon: "submissions" },
    { label: "Grading & Feedback", href: "/lecturer#feedback", icon: "feedback" },
  ],
  ADMIN: [
    { label: "Overview", href: "/admin", icon: "dashboard" },
    { label: "User Accounts", href: "/admin#users", icon: "users" },
    { label: "Role Governance", href: "/admin#roles", icon: "roles" },
    { label: "System Settings", href: "/admin#settings", icon: "settings" },
  ],
};

const roleLabels: Record<UserRole, string> = {
  STUDENT: "Student Workspace",
  LECTURER: "Lecturer Workspace",
  ADMIN: "Administrator Console",
};

export function Sidebar({ role, isOpen = false, onClose }: SidebarProps) {
  const pathname = usePathname();
  const items = roleNavItems[role];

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
            const isActive = pathname === baseHref && !item.href.includes("#");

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

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
        <p className="text-xs font-semibold text-slate-700">Foundation Mode</p>
        <p className="mt-1 text-xs text-slate-500">
          Authentication and PostgreSQL persistence will be connected in upcoming phases.
        </p>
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
