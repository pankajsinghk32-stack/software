import type { Metadata } from "next";
import Link from "next/link";
import { format } from "date-fns";
import { BookMarked, Download, User } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { getStudentPageContext } from "@/lib/student-page";
import { listStudentEnrolledModules } from "@/services/student.service";

export const metadata: Metadata = {
  title: "My Modules | UniTrack",
};

function formatBytes(bytes: number | null): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default async function StudentModulesPage() {
  const { studentId, user } = await getStudentPageContext();
  const modules = await listStudentEnrolledModules(studentId);

  return (
    <DashboardLayout
      role="STUDENT"
      title="My Modules"
      subtitle="Access your enrolled courses, module materials, and assigned coursework."
      user={user}
    >
      {modules.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-slate-500">
            You have not been enrolled in any modules yet. Once a lecturer enrolls you, your modules and materials will appear here.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {modules.map((mod) => (
            <Card key={mod.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="info">{mod.code}</Badge>
                  <Badge>{mod.semester}</Badge>
                </div>
                <CardTitle className="mt-3 flex items-center gap-2">
                  <BookMarked className="h-4 w-4 text-indigo-700" aria-hidden="true" />
                  {mod.title}
                </CardTitle>
                {mod.description && <CardDescription>{mod.description}</CardDescription>}
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    Lecturer: <strong className="text-slate-800">{mod.lecturerName}</strong>
                  </span>
                  <span>
                    Enrolled {format(new Date(mod.enrolledAt), "MMM d, yyyy")}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <Link
                    href="/student/assignments"
                    className="text-xs font-semibold text-indigo-700 hover:underline"
                  >
                    {mod.publishedAssignmentCount}{" "}
                    {mod.publishedAssignmentCount === 1 ? "Assignment" : "Assignments"}
                  </Link>

                  {mod.materialFileName ? (
                    <a
                      href={`/api/student/modules/${mod.id}/material`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{mod.materialFileName}</span>
                      {mod.materialFileSize ? (
                        <span className="text-slate-400">
                          ({formatBytes(mod.materialFileSize)})
                        </span>
                      ) : null}
                    </a>
                  ) : (
                    <span className="text-xs text-slate-400">No module file uploaded</span>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
