import type { Metadata } from "next";
import { format } from "date-fns";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StudentProfileForm } from "@/components/student/StudentProfileForm";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { prisma } from "@/lib/prisma";
import { getStudentPageContext } from "@/lib/student-page";
import { getStudentDashboardData } from "@/services/student.service";

export const metadata: Metadata = {
  title: "My Profile | UniTrack",
};

export default async function StudentProfilePage() {
  const { studentId, user } = await getStudentPageContext();

  const [account, dashboard] = await Promise.all([
    prisma.user.findUnique({
      where: { id: studentId },
      select: { fullName: true, email: true, role: true, isActive: true, createdAt: true },
    }),
    getStudentDashboardData(studentId),
  ]);

  return (
    <DashboardLayout
      role="STUDENT"
      title="My Profile"
      subtitle="Manage your student account details and review coursework summary."
      user={user}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
            <CardDescription>
              Update your display name shown on your academic submissions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <StudentProfileForm
              initialFullName={account?.fullName ?? user.fullName}
              email={account?.email ?? user.email}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Academic Summary</CardTitle>
            <CardDescription>Student account overview</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Role</span>
              <Badge variant="info">Student</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Status</span>
              <Badge variant="success">
                {account?.isActive ? "Active" : "Inactive"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Submitted Work</span>
              <span className="font-semibold text-slate-900">
                {dashboard.stats.submittedAssignments} / {dashboard.stats.totalAssignments}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Graded</span>
              <span className="font-semibold text-slate-900">
                {dashboard.stats.gradedAssignments}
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
