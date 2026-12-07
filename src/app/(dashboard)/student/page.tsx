import type { Metadata } from "next";
import { BookOpen, CalendarClock, CheckCircle2, FileUp } from "lucide-react";
import { AssignmentCard } from "@/components/dashboard/AssignmentCard";
import { StatCard } from "@/components/dashboard/StatCard";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { requireRole } from "@/lib/auth-helpers";
import type { AssignmentSummary } from "@/types";

export const metadata: Metadata = {
  title: "Student Dashboard | UniTrack",
};

const sampleAssignments: AssignmentSummary[] = [
  {
    id: "sample-1",
    title: "Software Requirements Specification (SRS)",
    courseCode: "SE-301",
    description:
      "Prepare the IEEE-formatted SRS document covering functional requirements, use-case diagrams, and non-functional constraints.",
    dueDate: "2026-12-12T23:59:00Z",
    maxScore: 100,
    status: "PENDING",
    lecturerName: "Dr. E. Carter",
  },
  {
    id: "sample-2",
    title: "Database Normalization & ER Modeling",
    courseCode: "CS-204",
    description:
      "Submit your normalized relational schema (up to 3NF) along with the entity-relationship diagram.",
    dueDate: "2026-12-09T17:00:00Z",
    maxScore: 50,
    status: "SUBMITTED",
    lecturerName: "Prof. M. Lin",
  },
  {
    id: "sample-3",
    title: "System Architecture Review Report",
    courseCode: "SE-305",
    description:
      "Evaluate layered vs. microservices trade-offs for a multi-role academic web platform.",
    dueDate: "2026-12-01T23:59:00Z",
    maxScore: 100,
    status: "GRADED",
    lecturerName: "Dr. R. Patel",
  },
];

export default async function StudentDashboardPage() {
  const session = await requireRole("STUDENT");

  return (
    <DashboardLayout
      role="STUDENT"
      title="Student Dashboard"
      subtitle="Track upcoming academic deadlines, assignment briefs, and submission status."
      user={{
        fullName: session.user.fullName,
        email: session.user.email,
        role: session.user.role,
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Active Assignments"
          value={3}
          subtitle="Placeholder preview data"
          icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          title="Due This Week"
          value={1}
          subtitle="Check deadlines regularly"
          icon={<CalendarClock className="h-5 w-5" aria-hidden="true" />}
          accentClassName="bg-amber-50 text-amber-700"
        />
        <StatCard
          title="Submitted"
          value={1}
          subtitle="Awaiting lecturer review"
          icon={<FileUp className="h-5 w-5" aria-hidden="true" />}
          accentClassName="bg-sky-50 text-sky-700"
        />
        <StatCard
          title="Graded"
          value={1}
          subtitle="Feedback available"
          icon={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
          accentClassName="bg-emerald-50 text-emerald-700"
        />
      </div>

      <section id="assignments" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Course Assignments (Placeholder Preview)
            </h2>
            <p className="text-sm text-slate-500">
              Live assignments will load from PostgreSQL via `/api/assignments` once connected.
            </p>
          </div>
          <Badge variant="info">Preview Mode</Badge>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {sampleAssignments.map((assignment) => (
            <AssignmentCard key={assignment.id} assignment={assignment} />
          ))}
        </div>
      </section>

      <section id="submissions">
        <Card>
          <CardHeader>
            <CardTitle>Submission Upload Queue</CardTitle>
            <CardDescription>
              File upload and submission status tracking will be implemented in an upcoming sprint.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600">
              Placeholder ready: students will attach PDF/ZIP coursework files here and inspect
              lecturer comments once `/api/submissions` and `/api/feedback` are connected to Prisma.
            </p>
          </CardContent>
        </Card>
      </section>
    </DashboardLayout>
  );
}
