import type { Metadata } from "next";
import { ClipboardCheck, FilePlus2, MessageSquareText, Users } from "lucide-react";
import { AssignmentCard } from "@/components/dashboard/AssignmentCard";
import { StatCard } from "@/components/dashboard/StatCard";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { requireRole } from "@/lib/auth-helpers";
import type { AssignmentSummary } from "@/types";

export const metadata: Metadata = {
  title: "Lecturer Dashboard | UniTrack",
};

const managedAssignments: AssignmentSummary[] = [
  {
    id: "lec-1",
    title: "Software Requirements Specification (SRS)",
    courseCode: "SE-301",
    description:
      "Published coursework brief for Software Engineering Group Project Milestone 1.",
    dueDate: "2026-12-12T23:59:00Z",
    maxScore: 100,
    status: "PENDING",
    lecturerName: "You",
  },
  {
    id: "lec-2",
    title: "Sprint 1 Architecture Presentation",
    courseCode: "SE-301",
    description:
      "Review student team architecture diagrams and provide structured grading feedback.",
    dueDate: "2026-12-05T16:00:00Z",
    maxScore: 50,
    status: "SUBMITTED",
    lecturerName: "You",
  },
];

export default async function LecturerDashboardPage() {
  const session = await requireRole("LECTURER");

  return (
    <DashboardLayout
      role="LECTURER"
      title="Lecturer Dashboard"
      subtitle="Create assignments, manage deadlines, review student submissions, and publish feedback."
      user={{
        fullName: session.user.fullName,
        email: session.user.email,
        role: session.user.role,
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Published Assignments"
          value={2}
          subtitle="Placeholder preview data"
          icon={<FilePlus2 className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          title="Enrolled Students"
          value={48}
          subtitle="Across active modules"
          icon={<Users className="h-5 w-5" aria-hidden="true" />}
          accentClassName="bg-sky-50 text-sky-700"
        />
        <StatCard
          title="Pending Reviews"
          value={14}
          subtitle="Submissions awaiting grading"
          icon={<ClipboardCheck className="h-5 w-5" aria-hidden="true" />}
          accentClassName="bg-amber-50 text-amber-700"
        />
        <StatCard
          title="Feedback Published"
          value={34}
          subtitle="Completed evaluations"
          icon={<MessageSquareText className="h-5 w-5" aria-hidden="true" />}
          accentClassName="bg-emerald-50 text-emerald-700"
        />
      </div>

      <section id="manage" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Managed Assignments (Placeholder Preview)
            </h2>
            <p className="text-sm text-slate-500">
              Assignment creation and deadline updates will persist through `/api/assignments`.
            </p>
          </div>
          <Badge variant="info">Preview Mode</Badge>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {managedAssignments.map((assignment) => (
            <AssignmentCard key={assignment.id} assignment={assignment} />
          ))}
        </div>
      </section>

      <section id="submissions" className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Student Submissions Review</CardTitle>
            <CardDescription>
              Placeholder container for `/api/submissions` integration.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600">
              Lecturers will inspect uploaded files, submission timestamps, and late-submission flags
              here once file storage and database models are implemented.
            </p>
          </CardContent>
        </Card>

        <Card id="feedback">
          <CardHeader>
            <CardTitle>Grading &amp; Feedback Panel</CardTitle>
            <CardDescription>
              Placeholder container for `/api/feedback` integration.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600">
              Lecturers will enter numerical scores and written evaluation comments for each
              student submission in this workspace.
            </p>
          </CardContent>
        </Card>
      </section>
    </DashboardLayout>
  );
}
