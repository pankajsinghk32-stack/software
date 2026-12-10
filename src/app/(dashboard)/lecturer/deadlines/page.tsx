import type { Metadata } from "next";
import Link from "next/link";
import { format } from "date-fns";
import { AlertTriangle, CalendarClock, CheckCircle2, FileText } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { getLecturerPageContext } from "@/lib/lecturer-page";
import { listLecturerAssignments } from "@/services/assignment.service";
import type { ComputedAssignmentStatus } from "@/types";

export const metadata: Metadata = {
  title: "Deadlines | UniTrack",
};

const statusMap: Record<
  ComputedAssignmentStatus,
  { label: string; variant: BadgeVariant }
> = {
  ACTIVE: { label: "Upcoming", variant: "success" },
  OVERDUE: { label: "Overdue", variant: "danger" },
  DRAFT: { label: "Draft", variant: "default" },
};

export default async function LecturerDeadlinesPage() {
  const { lecturerId, user } = await getLecturerPageContext();
  const assignments = await listLecturerAssignments(lecturerId);

  const overdue = assignments.filter((a) => a.computedStatus === "OVERDUE");
  const upcoming = assignments.filter((a) => a.computedStatus === "ACTIVE");
  const drafts = assignments.filter((a) => a.computedStatus === "DRAFT");

  return (
    <DashboardLayout
      role="LECTURER"
      title="Deadlines"
      subtitle="Track submission due dates, overdue coursework, and student completion across your modules."
      user={user}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Overdue Deadlines</p>
              <p className="mt-1 text-2xl font-bold text-rose-700">{overdue.length}</p>
            </div>
            <AlertTriangle className="h-6 w-6 text-rose-600" aria-hidden="true" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Active Upcoming</p>
              <p className="mt-1 text-2xl font-bold text-emerald-700">{upcoming.length}</p>
            </div>
            <CalendarClock className="h-6 w-6 text-emerald-600" aria-hidden="true" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Unpublished Drafts</p>
              <p className="mt-1 text-2xl font-bold text-slate-800">{drafts.length}</p>
            </div>
            <FileText className="h-6 w-6 text-slate-500" aria-hidden="true" />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Deadline Schedule</CardTitle>
          <CardDescription>
            Chronological view of all assignment deadlines with submitted, pending, and overdue student counts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {assignments.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No assignment deadlines scheduled yet.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {assignments.map((item) => {
                const statusInfo = statusMap[item.computedStatus];
                return (
                  <li
                    key={item.id}
                    className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="info">{item.moduleCode}</Badge>
                        <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                      </div>
                      <Link
                        href={`/lecturer/assignments/${item.id}`}
                        className="block text-sm font-semibold text-slate-900 hover:text-indigo-700 hover:underline"
                      >
                        {item.title}
                      </Link>
                      <p className="text-xs text-slate-500">
                        Due {format(new Date(item.dueDate), "EEEE, MMM d, yyyy 'at' h:mm a")}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      <span className="inline-flex items-center gap-1 text-slate-700">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        {item.submissionCount} submitted
                      </span>
                      <span className="text-slate-600">
                        {item.pendingStudentCount} pending
                      </span>
                      {item.overdueStudentCount > 0 && (
                        <span className="font-semibold text-rose-600">
                          {item.overdueStudentCount} overdue
                        </span>
                      )}
                      <Link
                        href={`/lecturer/assignments/${item.id}`}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                      >
                        View Details
                      </Link>
                    </div>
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
