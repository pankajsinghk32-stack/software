import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { ApiResponse } from "@/types";

export type StudentAuthResult =
  | { ok: true; studentId: string }
  | { ok: false; error: NextResponse<ApiResponse<null>> };

/**
 * Verifies an active STUDENT session for API Route Handlers.
 * Blocks unauthenticated users (401), deactivated accounts (403),
 * and non-student roles such as LECTURER or ADMIN (403).
 */
export async function requireStudentSession(): Promise<StudentAuthResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      ok: false,
      error: NextResponse.json<ApiResponse<null>>(
        { success: false, message: "Authentication required.", data: null },
        { status: 401 },
      ),
    };
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, role: true, isActive: true },
  });

  if (!dbUser) {
    return {
      ok: false,
      error: NextResponse.json<ApiResponse<null>>(
        { success: false, message: "Authentication required.", data: null },
        { status: 401 },
      ),
    };
  }

  if (!dbUser.isActive) {
    return {
      ok: false,
      error: NextResponse.json<ApiResponse<null>>(
        {
          success: false,
          message: "Your account has been deactivated.",
          data: null,
        },
        { status: 403 },
      ),
    };
  }

  if (dbUser.role !== "STUDENT") {
    return {
      ok: false,
      error: NextResponse.json<ApiResponse<null>>(
        {
          success: false,
          message: "Forbidden: student access is required.",
          data: null,
        },
        { status: 403 },
      ),
    };
  }

  return { ok: true, studentId: dbUser.id };
}
