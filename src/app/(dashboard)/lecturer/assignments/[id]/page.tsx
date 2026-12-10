import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { ArrowLeft, Download } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AssignmentForm } from "@/components/lecturer/AssignmentForm";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { getLecturerPageContext } from "@/lib/lecturer-page";
import { getLecturerAssignmentDetail } from "@/services/assignment.service";
import { listLecturerModules } from "@/services/module.service";
import type { StudentTrackingStatus } from "@/types";

export const metadata: Metadata = {
  title: "Assignment Details | UniTrack",
};

const trackingBadgeMap: Record<
  StudentTrackingStatus,
  { label: string; variant: BadgeVariant }
> = {
  SUBMITTED: { label: "Submitted", variant: "info" },
  SUBMITTED_LATE: { label: "Submitted Late", variant: "warning" },
  GRADED: { label: "Graded", variant: "success" },
  PENDING: { label: "Pending", variant: "default" },
  OVERDUE: { label: "Overdue", variant: "danger" },
};

export default async function LecturerAssignmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ lecturerId, user }, { id }] = await Promise.all([
    getLecturerPageContext(),
    params,
  ]);

  const [detail, modules] = await Promise.all([
    getLecturerAssignmentDetail(lecturerId, id),
    listLecturerModules(lecturerId),
  ]);

  if (!detail) {
    notFound();
  }

  const { assignment, trackingRows } = detail;

  return (
    <DashboardLayout
      role="LECTURER"
      title={assignment.title}
      subtitle={`${assignment.moduleCode} — ${assignment.moduleTitle}`}
      user={user}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/lecturer/assignments"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to My Assignments
        </Link>
        <div className="flex items-center gap-2">
          <Badge variant="info">{assignment.moduleCode}</Badge>
          <Badge
            variant={
              assignment.computedStatus === "ACTIVE"
                ? "success"
                : assignment.computedStatus === "OVERDUE"
                  ? "danger"
                  : "default"
            }
          >
            {assignment.computedStatus === "ACTIVE"
              ? "Published · Active"
              : assignment.computedStatus === "OVERDUE"
                ? "Overdue"
                : "Draft"}
          </Badge>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Student Submission Tracking</CardTitle>
          <CardDescription>
            Automatically tracks enrolled students as Submitted, Submitted Late, Graded, Pending, or Overdue.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-3 pr-4">Student</th>
                <th className="py-3 pr-4">Email</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 pr-4">Submitted At</th>
                <th className="py-3 pr-4">Marks</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {trackingRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500">
                    No students are enrolled in {assignment.moduleCode} yet.
                  </td>
                </tr>
              ) : (
                trackingRows.map((row) => {
                  const statusInfo = trackingBadgeMap[row.trackingStatus];
                  return (
                    <tr key={row.studentId}>
                      <td className="py-3 pr-4 font-medium text-slate-900">
                        {row.studentName}
                      </td>
                      <td className="py-3 pr-4 text-slate-600">{row.studentEmail}</td>
                      <td className="py-3 pr-4">
                        <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                      </td>
                      <td className="py-3 pr-4 text-slate-600">
                        {row.submittedAt
                          ? format(new Date(row.submittedAt), "MMM d, yyyy h:mm a")
                          : "—"}
                      </td>
                      <td className="py-3 pr-4 text-slate-700">
                        {row.score !== null
                          ? `${row.score} / ${assignment.maxScore}`
                          : row.hasFeedback
                            ? "Reviewed"
                            : "—"}
                      </td>
                      <td className="py-3 text-right">
                        {row.submissionId ? (
                          <div className="inline-flex items-center gap-2">
                            <a
                              href={`/api/lecturer/submissions/${row.submissionId}/download`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              Download
                            </a>
                            <Link
                              href="/lecturer/submissions"
                              className="text-xs font-semibold text-indigo-700 hover:underline"
                            >
                              Review
                            </Link>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Awaiting upload</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Edit Assignment</CardTitle>
          <CardDescription>
            Update the title, description, deadline, maximum marks, or publication status.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AssignmentForm
            modules={modules}
            mode="edit"
            initialAssignment={assignment}
          />
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
