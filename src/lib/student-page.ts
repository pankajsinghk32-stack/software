import { requireRole } from "@/lib/auth-helpers";
import type { UserRole } from "@/types";

export interface StudentPageContext {
  studentId: string;
  user: {
    fullName: string;
    email: string;
    role: UserRole;
  };
}

/**
 * Shared server-side guard for all Student dashboard pages.
 */
export async function getStudentPageContext(): Promise<StudentPageContext> {
  const session = await requireRole("STUDENT");
  return {
    studentId: session.user.id,
    user: {
      fullName: session.user.fullName,
      email: session.user.email ?? "",
      role: session.user.role,
    },
  };
}
