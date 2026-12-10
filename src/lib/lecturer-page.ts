import { requireRole } from "@/lib/auth-helpers";
import type { UserRole } from "@/types";

export interface LecturerPageContext {
  lecturerId: string;
  user: {
    fullName: string;
    email: string;
    role: UserRole;
  };
}

/**
 * Shared server-side guard for all Lecturer dashboard pages.
 */
export async function getLecturerPageContext(): Promise<LecturerPageContext> {
  const session = await requireRole("LECTURER");
  return {
    lecturerId: session.user.id,
    user: {
      fullName: session.user.fullName,
      email: session.user.email ?? "",
      role: session.user.role,
    },
  };
}
