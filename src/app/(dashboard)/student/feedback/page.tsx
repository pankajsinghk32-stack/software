import type { Metadata } from "next";
import Link from "next/link";
import { format } from "date-fns";
import { CheckCircle2, Clock } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { getStudentPageContext } from "@/lib/student-page";
import { listStudentSubmissions } from "@/services/student.service";

export const metadata: Metadata = {
  title: "Feedback & Grades | UniTrack",
};

export default async function StudentFeedbackPage() {
  const { studentId, user } = await getStudentPageContext();
  const submissions = await listStudentSubmissions(studentId);

  const graded = submissions.filter((s) => Boolean(s.feedback));
  const awaiting = submissions.filter((s) => !s.feedback);

  return (
    <DashboardLayout
      role="STUDENT"
      title="Feedback"
      subtitle="View written evaluations and marks published by your lecturers."
      user={user}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Reviewed Submissions</p>
              <p className="mt-1 text-2xl font-bold text-emerald-700">{graded.length}</p>
            </div>
            <CheckCircle2 className="h-6 w-6 text-emerald-600" aria-hidden="true" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Awaiting Evaluation</p>
              <p className="mt-1 text-2xl font-bold text-amber-700">{awaiting.length}</p>
            </div>
            <Clock className="h-6 w-6 text-amber-600" aria-hidden="true" />
          </CardContent>
        </Card>
      </div>

      {graded.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-slate-500">
            No lecturer feedback has been published for your submissions yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {graded.map((sub) => (
            <Card key={sub.id}>
              <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="info">{sub.moduleCode}</Badge>
                    {sub.isLate && <Badge variant="warning">Submitted Late</Badge>}
                  </div>
                  <CardTitle className="mt-2">{sub.assignmentTitle}</CardTitle>
                  <CardDescription>
                    Evaluated by {sub.lecturerName} · Reviewed{" "}
                    {format(
                      new Date(sub.feedback!.updatedAt),
                      "MMM d, yyyy 'at' h:mm a",
                    )}
                  </CardDescription>
                </div>

                <Badge variant="success" className="text-sm">
                  {sub.feedback?.score !== null && sub.feedback?.score !== undefined
                    ? `Marks: ${sub.feedback.score} / ${sub.maxScore}`
                    : "Reviewed (Comments Only)"}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800">
                  {sub.feedback?.comments}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>Submitted file: {sub.fileName}</span>
                  <Link
                    href={`/student/assignments/${sub.assignmentId}`}
                    className="font-semibold text-indigo-700 hover:underline"
                  >
                    View Assignment
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
