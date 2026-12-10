import type { Metadata } from "next";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StudentAssignmentsExplorer } from "@/components/student/StudentAssignmentsExplorer";
import { getStudentPageContext } from "@/lib/student-page";
import { listStudentPublishedAssignments } from "@/services/student.service";

export const metadata: Metadata = {
  title: "All Assignments | UniTrack",
};

export default async function StudentAssignmentsPage() {
  const { studentId, user } = await getStudentPageContext();
  const assignments = await listStudentPublishedAssignments(studentId);

  return (
    <DashboardLayout
      role="STUDENT"
      title="All Assignments"
      subtitle="Browse all published assignments, check deadlines, download briefs, and submit coursework."
      user={user}
    >
      <StudentAssignmentsExplorer assignments={assignments} />
    </DashboardLayout>
  );
}
