"use client";

import { useState, type ReactNode } from "react";
import { Navbar, type NavbarUser } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import type { UserRole } from "@/types";

export interface DashboardLayoutProps {
  role: UserRole;
  title: string;
  subtitle: string;
  user?: NavbarUser;
  children: ReactNode;
}

const portalNames: Record<UserRole, string> = {
  STUDENT: "Student Dashboard",
  LECTURER: "Lecturer Dashboard",
  ADMIN: "Administrator Dashboard",
};

export function DashboardLayout({
  role,
  title,
  subtitle,
  user,
  children,
}: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar
        showSidebarToggle
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        portalLabel={portalNames[role]}
        currentUser={user}
      />

      <div className="flex flex-1">
        <Sidebar
          role={role}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          userName={user?.fullName}
          userEmail={user?.email}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="border-b border-slate-200 pb-4">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {title}
              </h1>
              <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
            </div>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
