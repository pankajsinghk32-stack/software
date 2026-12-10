import type { Metadata } from "next";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { SubmissionsReviewTable } from "@/components/lecturer/SubmissionsReviewTable";
import { getLecturerPageContext } from "@/lib/lecturer-page";
import { listLecturerAssignments } from "@/services/assignment.service";
import { listLecturerSubmissions } from "@/services/submission.service";

export const metadata: Metadata = {
  title: "Feedback & Grading | UniTrack",
};

export default async function LecturerFeedbackPage() {
  const { lecturerId, user } = await getLecturerPageContext();
  const [submissions, assignments] = await Promise.all([
    listLecturerSubmissions(lecturerId),
    listLecturerAssignments(lecturerId),
  ]);

  return (
    <DashboardLayout
      role="LECTURER"
      title="Feedback"
      subtitle="Review pending student work, publish written evaluation feedback, and record optional marks."
      user={user}
    >
      <SubmissionsReviewTable
        initialSubmissions={submissions}
        assignments={assignments}
        defaultStatusFilter="PENDING_REVIEW"
      />
    </DashboardLayout>
  );
}
