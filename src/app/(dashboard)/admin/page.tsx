import type { Metadata } from "next";
import { Database, ShieldCheck, UserCheck, Users } from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Admin Dashboard | UniTrack",
};

const placeholderUsers = [
  { name: "Alex Johnson", email: "alex.johnson@university.edu", role: "Student", status: "Active" },
  { name: "Dr. Elena Carter", email: "e.carter@university.edu", role: "Lecturer", status: "Active" },
  { name: "System Admin", email: "admin@university.edu", role: "Admin", status: "Active" },
];

export default function AdminDashboardPage() {
  return (
    <DashboardLayout
      role="ADMIN"
      title="Administrator Dashboard"
      subtitle="Manage university user accounts, role permissions, and system configuration."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Accounts"
          value={3}
          subtitle="Placeholder preview rows"
          icon={<Users className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          title="Active Roles"
          value={3}
          subtitle="Student, Lecturer, Admin"
          icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
          accentClassName="bg-indigo-50 text-indigo-700"
        />
        <StatCard
          title="Verified Users"
          value={3}
          subtitle="Auth.js pending connection"
          icon={<UserCheck className="h-5 w-5" aria-hidden="true" />}
          accentClassName="bg-emerald-50 text-emerald-700"
        />
        <StatCard
          title="Database Target"
          value="PostgreSQL"
          subtitle="student_assignment_db"
          icon={<Database className="h-5 w-5" aria-hidden="true" />}
          accentClassName="bg-slate-100 text-slate-700"
        />
      </div>

      <section id="users">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>User Account Directory (Placeholder Preview)</CardTitle>
              <CardDescription>
                Live account management will connect to PostgreSQL via `/api/users`.
              </CardDescription>
            </div>
            <Badge variant="info">Preview Mode</Badge>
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
                {placeholderUsers.map((user) => (
                  <tr key={user.email}>
                    <td className="py-3 pr-4 font-medium text-slate-900">{user.name}</td>
                    <td className="py-3 pr-4 text-slate-600">{user.email}</td>
                    <td className="py-3 pr-4">
                      <Badge>{user.role}</Badge>
                    </td>
                    <td className="py-3">
                      <Badge variant="success">{user.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </section>

      <section id="roles" className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Role Governance</CardTitle>
            <CardDescription>Access control policy overview</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600">
              Administrator accounts are protected from public self-registration. Role
              assignments and account deactivation controls will be managed here.
            </p>
          </CardContent>
        </Card>

        <Card id="settings">
          <CardHeader>
            <CardTitle>Environment &amp; Database Status</CardTitle>
            <CardDescription>Server-side configuration checklist</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600">
              Prisma ORM is prepared for local PostgreSQL (`student_assignment_db`) via{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">src/lib/prisma.ts</code>.
              Create a local <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">.env</code>{" "}
              file from <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">.env.example</code>{" "}
              when ready to connect.
            </p>
          </CardContent>
        </Card>
      </section>
    </DashboardLayout>
  );
}
