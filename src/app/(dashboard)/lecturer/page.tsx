import type { Metadata } from "next";
import Link from "next/link";
import { format } from "date-fns";
import {
  AlertTriangle,
  ArrowRight,
  BookMarked,
  ClipboardCheck,
  Clock,
  Download,
  FilePlus2,
  FileText,
} from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { getLecturerPageContext } from "@/lib/lecturer-page";
import { getLecturerDashboardData } from "@/services/assignment.service";
import type { ComputedAssignmentStatus } from "@/types";

export const metadata: Metadata = {
  title: "Lecturer Dashboard | UniTrack",
};

const assignmentBadgeMap: Record<
  ComputedAssignmentStatus,
  { label: string; variant: BadgeVariant }
> = {
  ACTIVE: { label: "Published", variant: "success" },
  DRAFT: { label: "Draft", variant: "default" },
  OVERDUE: { label: "Overdue", variant: "danger" },
};

export default async function LecturerDashboardPage() {
  const { lecturerId, user } = await getLecturerPageContext();
  const dashboard = await getLecturerDashboardData(lecturerId);
  const { stats, modules, assignments, recentSubmissions } = dashboard;

  const pendingWorkCount = stats.pendingReviews + stats.pendingStudentWork;

  return (
    <DashboardLayout
      role="LECTURER"
      title="Lecturer Dashboard"
      subtitle="Monitor assignment progress, review student submissions, and manage module deadlines."
      user={user}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Assignments"
          value={stats.totalAssignments}
          subtitle={`${stats.publishedAssignments} published · ${stats.draftAssignments} draft`}
          icon={<FilePlus2 className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          title="Total Submissions"
          value={stats.totalSubmissions}
          subtitle={`Across ${stats.assignedModules} assigned ${
            stats.assignedModules === 1 ? "module" : "modules"
          }`}
          icon={<ClipboardCheck className="h-5 w-5" aria-hidden="true" />}
          accentClassName="bg-sky-50 text-sky-700"
        />
        <StatCard
          title="Pending Work"
          value={pendingWorkCount}
          subtitle={`${stats.pendingReviews} awaiting review · ${stats.pendingStudentWork} not submitted`}
          icon={<Clock className="h-5 w-5" aria-hidden="true" />}
          accentClassName="bg-amber-50 text-amber-700"
        />
        <StatCard
          title="Overdue Assignments"
          value={stats.overdueAssignments}
          subtitle={`${stats.overdueStudentWork} overdue student ${
            stats.overdueStudentWork === 1 ? "item" : "items"
          }`}
          icon={<AlertTriangle className="h-5 w-5" aria-hidden="true" />}
          accentClassName="bg-rose-50 text-rose-700"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Recent Assignments</CardTitle>
              <CardDescription>
                Published coursework, drafts, and deadline status.
              </CardDescription>
            </div>
            <Link
              href="/lecturer/assignments"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>
          <CardContent>
            {assignments.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                <p>No assignments created yet.</p>
                <Link
                  href="/lecturer/assignments/new"
                  className="mt-2 inline-block text-xs font-semibold text-indigo-700 hover:underline"
                >
                  Create your first assignment
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {assignments.slice(0, 5).map((item) => {
                  const statusBadge = assignmentBadgeMap[item.computedStatus];
                  return (
                    <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-indigo-700">
                              {item.moduleCode}
                            </span>
                            <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
                          </div>
                          <Link
                            href={`/lecturer/assignments/${item.id}`}
                            className="mt-1 block truncate text-sm font-semibold text-slate-900 hover:text-indigo-700 hover:underline"
                          >
                            {item.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-slate-500">
                            Due {format(new Date(item.dueDate), "MMM d, yyyy 'at' h:mm a")} ·{" "}
                            {item.submissionCount}/{item.enrolledCount} submitted
                          </p>
                        </div>
                        <Link
                          href={`/lecturer/assignments/${item.id}`}
                          className="shrink-0 text-xs font-medium text-indigo-700 hover:underline"
                        >
                          Manage
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Recent Student Submissions</CardTitle>
              <CardDescription>
                Download uploaded deliverables and publish review feedback.
              </CardDescription>
            </div>
            <Link
              href="/lecturer/submissions"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>
          <CardContent>
            {recentSubmissions.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                No student submissions have been uploaded yet.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recentSubmissions.slice(0, 5).map((sub) => (
                  <li key={sub.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">
                            {sub.studentName}
                          </span>
                          {sub.feedback ? (
                            <Badge variant="success">Graded</Badge>
                          ) : (
                            <Badge variant="warning">Pending Review</Badge>
                          )}
                          {sub.isLate && <Badge variant="danger">Late</Badge>}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-600">
                          {sub.moduleCode} · {sub.assignmentTitle}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                          <FileText className="h-3 w-3" aria-hidden="true" />
                          {sub.fileName}
                        </p>
                      </div>
                      <a
                        href={`/api/lecturer/submissions/${sub.id}/download`}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        Download
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>Assigned Modules</CardTitle>
            <CardDescription>
              Courses currently assigned to your teaching schedule.
            </CardDescription>
          </div>
          <Link
            href="/lecturer/modules"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
          >
            Manage Modules
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </CardHeader>
        <CardContent>
          {modules.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
              No modules assigned yet.{" "}
              <Link
                href="/lecturer/modules"
                className="font-semibold text-indigo-700 hover:underline"
              >
                Add a module
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {modules.map((mod) => (
                <div
                  key={mod.id}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="flex items-center justify-between">
                    <Badge variant="info">{mod.code}</Badge>
                    <span className="text-xs text-slate-500">{mod.semester}</span>
                  </div>
                  <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                    <BookMarked className="h-4 w-4 text-indigo-700" aria-hidden="true" />
                    {mod.title}
                  </p>
                  <p className="mt-2 text-xs text-slate-600">
                    {mod.enrolledCount} enrolled students · {mod.assignmentCount} assignments
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
