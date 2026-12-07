import type { Metadata } from "next";
import { ShieldCheck, Users } from "lucide-react";
import { requireRole } from "@/lib/auth-helpers";
import { listUsers } from "@/services/user.service";
import { StatCard } from "@/components/dashboard/StatCard";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Admin Dashboard | UniTrack",
};

const roleBadgeLabels = {
  STUDENT: "Student",
  LECTURER: "Lecturer",
  ADMIN: "Admin",
} as const;

export default async function AdminDashboardPage() {
  const session = await requireRole("ADMIN");
  const usersResult = await listUsers();
  const users = usersResult.data ?? [];

  return (
    <DashboardLayout
      role="ADMIN"
      title="Administrator Dashboard"
      subtitle="Manage university user accounts, role permissions, and system configuration."
      user={{
        fullName: session.user.fullName,
        email: session.user.email,
        role: session.user.role,
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          title="Total Accounts"
          value={users.length}
          subtitle="Registered in PostgreSQL"
          icon={<Users className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          title="Active Roles"
          value={3}
          subtitle="Student, Lecturer, Admin"
          icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
          accentClassName="bg-indigo-50 text-indigo-700"
        />
      </div>

      <section id="users">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>User Account Directory</CardTitle>
              <CardDescription>
                Live accounts stored in PostgreSQL and served via `/api/users`.
              </CardDescription>
            </div>
            <Badge variant="success">Live Database</Badge>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="py-3 pr-4">Full Name</th>
                  <th className="py-3 pr-4">Email</th>
                  <th className="py-3 pr-4">Role</th>
                  <th className="py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-slate-500">
                      No user accounts found.
                    </td>
                  </tr>
                ) : (
                  users.map((user) => (
                    <tr key={user.id}>
                      <td className="py-3 pr-4 font-medium text-slate-900">{user.fullName}</td>
                      <td className="py-3 pr-4 text-slate-600">{user.email}</td>
                      <td className="py-3 pr-4">
                        <Badge>{roleBadgeLabels[user.role]}</Badge>
                      </td>
                      <td className="py-3">
                        <Badge variant="success">Active</Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </section>
    </DashboardLayout>
  );
}
