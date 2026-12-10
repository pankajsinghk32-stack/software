import type { Metadata } from "next";
import { format } from "date-fns";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { LecturerProfileForm } from "@/components/lecturer/LecturerProfileForm";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { getLecturerPageContext } from "@/lib/lecturer-page";
import { prisma } from "@/lib/prisma";
import { getLecturerDashboardData } from "@/services/assignment.service";

export const metadata: Metadata = {
  title: "Lecturer Profile | UniTrack",
};

export default async function LecturerProfilePage() {
  const { lecturerId, user } = await getLecturerPageContext();

  const [account, dashboard] = await Promise.all([
    prisma.user.findUnique({
      where: { id: lecturerId },
      select: { fullName: true, email: true, role: true, isActive: true, createdAt: true },
    }),
    getLecturerDashboardData(lecturerId),
  ]);

  return (
    <DashboardLayout
      role="LECTURER"
      title="Profile"
      subtitle="Manage your lecturer account details and review teaching summary."
      user={user}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
            <CardDescription>
              Update your display name shown to students on assignments and feedback.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LecturerProfileForm
              initialFullName={account?.fullName ?? user.fullName}
              email={account?.email ?? user.email}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Account Summary</CardTitle>
            <CardDescription>Academic role &amp; activity</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Role</span>
              <Badge variant="info">Lecturer</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Status</span>
              <Badge variant="success">
                {account?.isActive ? "Active" : "Inactive"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Assigned Modules</span>
              <span className="font-semibold text-slate-900">
                {dashboard.stats.assignedModules}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Published Assignments</span>
              <span className="font-semibold text-slate-900">
                {dashboard.stats.publishedAssignments}
              </span>
            </div>
            {account?.createdAt && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Member Since</span>
                <span className="text-slate-700">
                  {format(account.createdAt, "MMM d, yyyy")}
                </span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
