import type { Metadata } from "next";
import Link from "next/link";
import { format } from "date-fns";
import { Download, FileText } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { getStudentPageContext } from "@/lib/student-page";
import { listStudentSubmissions } from "@/services/student.service";

export const metadata: Metadata = {
  title: "My Submissions | UniTrack",
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default async function StudentSubmissionsPage() {
  const { studentId, user } = await getStudentPageContext();
  const submissions = await listStudentSubmissions(studentId);

  return (
    <DashboardLayout
      role="STUDENT"
      title="My Submissions"
      subtitle="Review your complete submission history, timestamps, statuses, and feedback."
      user={user}
    >
      <Card>
        <CardHeader>
          <CardTitle>Submission History</CardTitle>
          <CardDescription>
            {submissions.length}{" "}
            {submissions.length === 1 ? "submission" : "submissions"} uploaded across your assignments.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {submissions.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
              <p>You have not uploaded any coursework files yet.</p>
              <Link
                href="/student/assignments"
                className="mt-2 inline-block text-xs font-semibold text-indigo-700 hover:underline"
              >
                Browse Published Assignments
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <th className="py-3 pr-4">Assignment</th>
                    <th className="py-3 pr-4">Uploaded File</th>
                    <th className="py-3 pr-4">Submitted Date &amp; Time</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Marks</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {submissions.map((sub) => (
                    <tr key={sub.id}>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2">
                          <Badge variant="info">{sub.moduleCode}</Badge>
                          <Link
                            href={`/student/assignments/${sub.assignmentId}`}
                            className="font-medium text-slate-900 hover:text-indigo-700 hover:underline"
                          >
                            {sub.assignmentTitle}
                          </Link>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          {sub.fileName} ({formatBytes(sub.fileSize)})
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-slate-600">
                        {format(new Date(sub.submittedAt), "MMM d, yyyy 'at' h:mm a")}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex flex-wrap gap-1.5">
                          {sub.feedback ? (
                            <Badge variant="success">Graded</Badge>
                          ) : sub.isLate ? (
                            <Badge variant="warning">Submitted Late</Badge>
                          ) : (
                            <Badge variant="info">Submitted</Badge>
                          )}
                          {sub.feedback && sub.isLate && (
                            <Badge variant="warning">Late</Badge>
                          )}
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-medium text-slate-800">
                        {sub.feedback
                          ? sub.feedback.score !== null
                            ? `${sub.feedback.score} / ${sub.maxScore}`
                            : "Reviewed"
                          : "Pending"}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <a
                            href={`/api/student/submissions/${sub.id}/download`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            Download
                          </a>
                          <Link
                            href={`/student/assignments/${sub.assignmentId}`}
                            className="text-xs font-semibold text-indigo-700 hover:underline"
                          >
                            Details
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
