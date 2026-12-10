import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Download,
  FileText,
  User,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StudentAssignmentUploadForm } from "@/components/student/StudentAssignmentUploadForm";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { getStudentPageContext } from "@/lib/student-page";
import { getStudentAssignmentDetail } from "@/services/student.service";
import type { StudentTrackingStatus } from "@/types";

export const metadata: Metadata = {
  title: "Assignment Details | UniTrack",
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

export default async function StudentAssignmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ studentId, user }, { id }] = await Promise.all([
    getStudentPageContext(),
    params,
  ]);

  const assignment = await getStudentAssignmentDetail(studentId, id);
  if (!assignment) {
    notFound();
  }

  const badge = statusBadgeMap[assignment.trackingStatus];

  return (
    <DashboardLayout
      role="STUDENT"
      title={assignment.title}
      subtitle={`${assignment.moduleCode} — ${assignment.moduleTitle}`}
      user={user}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/student/assignments"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to All Assignments
        </Link>

        <div className="flex items-center gap-2">
          <Badge variant="info">{assignment.moduleCode}</Badge>
          <Badge variant={badge.variant}>{badge.label}</Badge>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Assignment Brief &amp; Instructions</CardTitle>
            <CardDescription>
              Read the requirements carefully before uploading your completed work.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {assignment.moduleMaterialFileName && (
              <a
                href={`/api/student/modules/${assignment.moduleId}/material`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Module File ({assignment.moduleCode}: {assignment.moduleMaterialFileName})
              </a>
            )}
            {assignment.materialFileName && (
              <a
                href={`/api/student/assignments/${assignment.id}/material?type=attachment`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download Assignment Material
              </a>
            )}
            <a
              href={`/api/student/assignments/${assignment.id}/material?type=brief`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download Brief (.txt)
            </a>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
            {assignment.description}
          </p>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
              Deadline:{" "}
              <strong className="text-slate-900">
                {format(new Date(assignment.dueDate), "EEEE, MMM d, yyyy 'at' h:mm a")}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <User className="h-4 w-4 text-slate-400" aria-hidden="true" />
              Lecturer: <strong className="text-slate-900">{assignment.lecturerName}</strong>
            </span>
            <span>
              Maximum Marks: <strong className="text-slate-900">{assignment.maxScore}</strong>
            </span>
          </div>
        </CardContent>
      </Card>

      {assignment.submission && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Your Current Submission</CardTitle>
              <CardDescription>
                Submitted{" "}
                {format(
                  new Date(assignment.submission.submittedAt),
                  "MMM d, yyyy 'at' h:mm a",
                )}
              </CardDescription>
            </div>
            <a
              href={`/api/student/submissions/${assignment.submission.id}/download`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download My File
            </a>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <FileText className="h-4 w-4 text-slate-500" aria-hidden="true" />
              <span className="font-medium text-slate-900">
                {assignment.submission.fileName}
              </span>
              {assignment.submission.isLate && (
                <Badge variant="warning">Submitted Late</Badge>
              )}
            </div>

            {assignment.submission.notes && (
              <p className="text-xs text-slate-600">
                Your notes: &ldquo;{assignment.submission.notes}&rdquo;
              </p>
            )}

            {assignment.submission.feedback && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
                <div className="flex items-center justify-between gap-2 font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    Lecturer Feedback
                  </span>
                  <span>
                    {assignment.submission.feedback.score !== null
                      ? `Marks: ${assignment.submission.feedback.score} / ${assignment.maxScore}`
                      : "Comments Only"}
                  </span>
                </div>
                <p className="mt-2 text-sm text-emerald-900">
                  {assignment.submission.feedback.comments}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>
            {assignment.submission ? "Update Submission" : "Upload Completed Assignment"}
          </CardTitle>
          <CardDescription>
            Submissions uploaded after the deadline are automatically marked as submitted late.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <StudentAssignmentUploadForm
            assignmentId={assignment.id}
            existingSubmission={assignment.submission}
          />
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
