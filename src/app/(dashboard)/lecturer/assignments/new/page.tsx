import type { Metadata } from "next";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AssignmentForm } from "@/components/lecturer/AssignmentForm";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { getLecturerPageContext } from "@/lib/lecturer-page";
import { listLecturerModules } from "@/services/module.service";

export const metadata: Metadata = {
  title: "Create Assignment | UniTrack",
};

export default async function CreateAssignmentPage({
  searchParams,
}: {
  searchParams: Promise<{ moduleId?: string }>;
}) {
  const [{ lecturerId, user }, params] = await Promise.all([
    getLecturerPageContext(),
    searchParams,
  ]);
  const modules = await listLecturerModules(lecturerId);

  const orderedModules =
    params.moduleId && modules.some((m) => m.id === params.moduleId)
      ? [
          ...modules.filter((m) => m.id === params.moduleId),
          ...modules.filter((m) => m.id !== params.moduleId),
        ]
      : modules;

  return (
    <DashboardLayout
      role="LECTURER"
      title="Create Assignment"
      subtitle="Author a new coursework brief, configure the deadline, and save as draft or publish."
      user={user}
    >
      <Card>
        <CardHeader>
          <CardTitle>Assignment Details</CardTitle>
          <CardDescription>
            Select one of your assigned modules and set the submission deadline.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AssignmentForm modules={orderedModules} mode="create" />
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
