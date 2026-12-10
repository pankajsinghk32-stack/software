import type { Metadata } from "next";
import { ShieldCheck, Users } from "lucide-react";
import { requireRole } from "@/lib/auth-helpers";
import { listAllModulesForAdmin } from "@/services/module.service";
import { listUsers } from "@/services/user.service";
import { AdminModuleManager } from "@/components/dashboard/AdminModuleManager";
import { StatCard } from "@/components/dashboard/StatCard";
import { UserDirectoryTable } from "@/components/dashboard/UserDirectoryTable";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Admin Dashboard | UniTrack",
};

export default async function AdminDashboardPage() {
  const session = await requireRole("ADMIN");
  const [usersResult, modules] = await Promise.all([
    listUsers(),
    listAllModulesForAdmin(),
  ]);
  const users = usersResult.data ?? [];
  const activeLecturers = users.filter(
    (u) => u.role === "LECTURER" && u.isActive,
  );

  return (
    <DashboardLayout
      role="ADMIN"
      title="Administrator Dashboard"
      subtitle="Manage university user accounts and assign academic modules to lecturers."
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
          subtitle="Active university accounts"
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
                Overview of registered Student, Lecturer, and Administrator accounts.
              </CardDescription>
            </div>
            <Badge variant="info">
              {users.length} {users.length === 1 ? "Account" : "Accounts"}
            </Badge>
          </CardHeader>
          <CardContent>
            <UserDirectoryTable initialUsers={users} />
          </CardContent>
        </Card>
      </section>

      <section id="modules">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Module Assignment Management</CardTitle>
              <CardDescription>
                Create academic modules and assign them to lecturers.
              </CardDescription>
            </div>
            <Badge variant="info">
              {modules.length} {modules.length === 1 ? "Module" : "Modules"}
            </Badge>
          </CardHeader>
          <CardContent>
            <AdminModuleManager
              initialModules={modules}
              lecturers={activeLecturers}
            />
          </CardContent>
        </Card>
      </section>
    </DashboardLayout>
  );
}
