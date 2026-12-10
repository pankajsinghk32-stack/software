import type { Metadata } from "next";
import Link from "next/link";
import { format } from "date-fns";
import { AlertTriangle, CalendarClock, CheckCircle2 } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { getStudentPageContext } from "@/lib/student-page";
import { listStudentPublishedAssignments } from "@/services/student.service";
import type { StudentTrackingStatus } from "@/types";

export const metadata: Metadata = {
  title: "Upcoming Deadlines | UniTrack",
};

const statusBadgeMap: Record<
  StudentTrackingStatus,
  { label: string; variant: BadgeVariant }
> = {
  PENDING: { label: "Pending", variant: "warning" },
  OVERDUE: { label: "Overdue", variant: "danger" },
  SUBMITTED: { label: "Submitted", variant: "info" },
  SUBMITTED_LATE: { label: "Submitted Late", variant: "warning" },
  GRADED: { label: "Graded", variant: "success" },
};

export default async function StudentDeadlinesPage() {
  const { studentId, user } = await getStudentPageContext();
  const assignments = await listStudentPublishedAssignments(studentId);

  const overdue = assignments.filter((a) => a.trackingStatus === "OVERDUE");
  const upcoming = assignments.filter((a) => a.trackingStatus === "PENDING");
  const completed = assignments.filter(
    (a) =>
      a.trackingStatus === "SUBMITTED" ||
      a.trackingStatus === "SUBMITTED_LATE" ||
      a.trackingStatus === "GRADED",
  );

  return (
    <DashboardLayout
      role="STUDENT"
      title="Upcoming Deadlines"
      subtitle="Monitor approaching due dates, overdue work, and completed assignments."
      user={user}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Overdue Work</p>
              <p className="mt-1 text-2xl font-bold text-rose-700">{overdue.length}</p>
            </div>
            <AlertTriangle className="h-6 w-6 text-rose-600" aria-hidden="true" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Pending Upcoming</p>
              <p className="mt-1 text-2xl font-bold text-amber-700">{upcoming.length}</p>
            </div>
            <CalendarClock className="h-6 w-6 text-amber-600" aria-hidden="true" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Submitted</p>
              <p className="mt-1 text-2xl font-bold text-emerald-700">{completed.length}</p>
            </div>
            <CheckCircle2 className="h-6 w-6 text-emerald-600" aria-hidden="true" />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Coursework Deadline Timeline</CardTitle>
          <CardDescription>
            Sorted chronologically by submission deadline.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {assignments.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No published assignment deadlines right now.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {assignments.map((item) => {
                const status = statusBadgeMap[item.trackingStatus];
                return (
                  <li
                    key={item.id}
                    className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="info">{item.moduleCode}</Badge>
                        <Badge variant={status.variant}>{status.label}</Badge>
                      </div>
                      <Link
                        href={`/student/assignments/${item.id}`}
                        className="block text-sm font-semibold text-slate-900 hover:text-indigo-700 hover:underline"
                      >
                        {item.title}
                      </Link>
                      <p className="text-xs text-slate-500">
                        Due {format(new Date(item.dueDate), "EEEE, MMM d, yyyy 'at' h:mm a")} ·{" "}
                        {item.lecturerName}
                      </p>
                    </div>

                    <Link
                      href={`/student/assignments/${item.id}`}
                      className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {item.submission ? "View Submission" : "Upload Work"}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
