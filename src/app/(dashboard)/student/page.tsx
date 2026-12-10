import type { Metadata } from "next";
import Link from "next/link";
import { format } from "date-fns";
import {
  AlertTriangle,
  ArrowRight,
  BookMarked,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  FileUp,
} from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { getStudentPageContext } from "@/lib/student-page";
import { getStudentDashboardData } from "@/services/student.service";
import type { StudentTrackingStatus } from "@/types";

export const metadata: Metadata = {
  title: "Student Dashboard | UniTrack",
};

const trackingBadgeMap: Record<
  StudentTrackingStatus,
  { label: string; variant: BadgeVariant }
> = {
  PENDING: { label: "Pending", variant: "warning" },
  OVERDUE: { label: "Overdue", variant: "danger" },
  SUBMITTED: { label: "Submitted", variant: "info" },
  SUBMITTED_LATE: { label: "Submitted Late", variant: "warning" },
  GRADED: { label: "Graded", variant: "success" },
};

export default async function StudentDashboardPage() {
  const { studentId, user } = await getStudentPageContext();
  const dashboard = await getStudentDashboardData(studentId);
  const { stats, modules, assignments, submissions } = dashboard;

  const reviewedSubmissions = submissions.filter((s) => Boolean(s.feedback));

  return (
    <DashboardLayout
      role="STUDENT"
      title="Student Dashboard"
      subtitle="Track published coursework, upcoming deadlines, file submissions, and lecturer feedback."
      user={user}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          title="Total Assignments"
          value={stats.totalAssignments}
          subtitle="Published coursework"
          icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          title="Pending"
          value={stats.pendingAssignments}
          subtitle="Awaiting your submission"
          icon={<Clock className="h-5 w-5" aria-hidden="true" />}
          accentClassName="bg-amber-50 text-amber-700"
        />
        <StatCard
          title="Submitted"
          value={stats.submittedAssignments}
          subtitle={`${stats.gradedAssignments} graded`}
          icon={<FileUp className="h-5 w-5" aria-hidden="true" />}
          accentClassName="bg-sky-50 text-sky-700"
        />
        <StatCard
          title="Upcoming Deadlines"
          value={stats.upcomingDeadlines}
          subtitle="Due before deadline"
          icon={<CalendarClock className="h-5 w-5" aria-hidden="true" />}
          accentClassName="bg-indigo-50 text-indigo-700"
        />
        <StatCard
          title="Overdue Work"
          value={stats.overdueWork}
          subtitle="Past due date"
          icon={<AlertTriangle className="h-5 w-5" aria-hidden="true" />}
          accentClassName="bg-rose-50 text-rose-700"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Published Assignments</CardTitle>
              <CardDescription>
                View instructions, download briefs, and upload completed work.
              </CardDescription>
            </div>
            <Link
              href="/student/assignments"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>
          <CardContent>
            {assignments.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                No published assignments are available yet.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {assignments.slice(0, 5).map((item) => {
                  const status = trackingBadgeMap[item.trackingStatus];
                  return (
                    <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="info">{item.moduleCode}</Badge>
                            <Badge variant={status.variant}>{status.label}</Badge>
                          </div>
                          <Link
                            href={`/student/assignments/${item.id}`}
                            className="mt-1 block truncate text-sm font-semibold text-slate-900 hover:text-indigo-700 hover:underline"
                          >
                            {item.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-slate-500">
                            Due {format(new Date(item.dueDate), "MMM d, yyyy 'at' h:mm a")} ·{" "}
                            {item.lecturerName}
                          </p>
                        </div>

                        <Link
                          href={`/student/assignments/${item.id}`}
                          className="shrink-0 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          {item.submission ? "Details" : "Submit"}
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
              <CardTitle>Recent Submissions &amp; Feedback</CardTitle>
              <CardDescription>
                Your uploaded files, submission timestamps, and lecturer marks.
              </CardDescription>
            </div>
            <Link
              href="/student/submissions"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
            >
              History
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>
          <CardContent>
            {submissions.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                You have not uploaded any submissions yet.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {submissions.slice(0, 5).map((sub) => (
                  <li key={sub.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-indigo-700">
                            {sub.moduleCode}
                          </span>
                          {sub.feedback ? (
                            <Badge variant="success">
                              {sub.feedback.score !== null
                                ? `Graded: ${sub.feedback.score}/${sub.maxScore}`
                                : "Reviewed"}
                            </Badge>
                          ) : sub.isLate ? (
                            <Badge variant="warning">Submitted Late</Badge>
                          ) : (
                            <Badge variant="info">Submitted</Badge>
                          )}
                        </div>
                        <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                          {sub.assignmentTitle}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Uploaded {format(new Date(sub.submittedAt), "MMM d, yyyy 'at' h:mm a")}
                        </p>
                      </div>
                      <a
                        href={`/api/student/submissions/${sub.id}/download`}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        File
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
            <CardTitle>My Enrolled Modules</CardTitle>
            <CardDescription>
              Courses you are enrolled in and downloadable module materials.
            </CardDescription>
          </div>
          <Link
            href="/student/modules"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </CardHeader>
        <CardContent>
          {modules.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
              You are not enrolled in any modules yet.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {modules.slice(0, 3).map((mod) => (
                <div
                  key={mod.id}
                  className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <Badge variant="info">{mod.code}</Badge>
                      <span className="text-xs text-slate-500">{mod.semester}</span>
                    </div>
                    <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      <BookMarked className="h-4 w-4 text-indigo-700" aria-hidden="true" />
                      {mod.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {mod.lecturerName} · {mod.publishedAssignmentCount}{" "}
                      {mod.publishedAssignmentCount === 1 ? "assignment" : "assignments"}
                    </p>
                  </div>
                  {mod.materialFileName && (
                    <a
                      href={`/api/student/modules/${mod.id}/material`}
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      {mod.materialFileName}
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {reviewedSubmissions.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Latest Lecturer Feedback</CardTitle>
              <CardDescription>
                Evaluation comments and marks released by your lecturers.
              </CardDescription>
            </div>
            <Link
              href="/student/feedback"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
            >
              All Feedback
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {reviewedSubmissions.slice(0, 2).map((sub) => (
              <div
                key={sub.id}
                className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-4 text-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    {sub.assignmentTitle}
                  </span>
                  <Badge variant="success">
                    {sub.feedback?.score !== null && sub.feedback?.score !== undefined
                      ? `${sub.feedback.score} / ${sub.maxScore}`
                      : "Reviewed"}
                  </Badge>
                </div>
                <p className="mt-2 text-xs text-slate-700">{sub.feedback?.comments}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </DashboardLayout>
  );
}
