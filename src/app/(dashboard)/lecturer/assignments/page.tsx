import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { LecturerAssignmentsManager } from "@/components/lecturer/LecturerAssignmentsManager";
import { getLecturerPageContext } from "@/lib/lecturer-page";
import { listLecturerAssignments } from "@/services/assignment.service";
import { listLecturerModules } from "@/services/module.service";

export const metadata: Metadata = {
  title: "My Assignments | UniTrack",
};

export default async function LecturerAssignmentsPage() {
  const { lecturerId, user } = await getLecturerPageContext();
  const [assignments, modules] = await Promise.all([
    listLecturerAssignments(lecturerId),
    listLecturerModules(lecturerId),
  ]);

  return (
    <DashboardLayout
      role="LECTURER"
      title="My Assignments"
      subtitle="Manage drafts, publish coursework, update deadlines, and track student submissions."
      user={user}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Showing {assignments.length}{" "}
          {assignments.length === 1 ? "assignment" : "assignments"} across your modules.
        </p>
        <Link
          href="/lecturer/assignments/new"
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-700 px-4 text-sm font-medium text-white shadow-sm hover:bg-indigo-800"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Create Assignment
        </Link>
      </div>

      <LecturerAssignmentsManager
        initialAssignments={assignments}
        modules={modules}
      />
    </DashboardLayout>
  );
}
