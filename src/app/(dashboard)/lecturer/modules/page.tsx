import type { Metadata } from "next";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ModuleManager } from "@/components/lecturer/ModuleManager";
import { getLecturerPageContext } from "@/lib/lecturer-page";
import { listLecturerModules } from "@/services/module.service";

export const metadata: Metadata = {
  title: "My Modules | UniTrack",
};

export default async function LecturerModulesPage() {
  const { lecturerId, user } = await getLecturerPageContext();
  const modules = await listLecturerModules(lecturerId);

  return (
    <DashboardLayout
      role="LECTURER"
      title="My Modules"
      subtitle="View your assigned modules, enrolled student counts, and module assignments."
      user={user}
    >
      <ModuleManager initialModules={modules} />
    </DashboardLayout>
  );
}
