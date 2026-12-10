import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { ApiResponse } from "@/types";

export type AdminAuthResult =
  | { ok: true; adminId: string }
  | { ok: false; error: NextResponse<ApiResponse<null>> };

/**
 * Verifies an active ADMIN session for API Route Handlers.
 */
export async function requireAdminSession(): Promise<AdminAuthResult> {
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

  if (!dbUser || !dbUser.isActive) {
    return {
      ok: false,
      error: NextResponse.json<ApiResponse<null>>(
        { success: false, message: "Authentication required.", data: null },
        { status: 401 },
      ),
    };
  }

  if (dbUser.role !== "ADMIN") {
    return {
      ok: false,
      error: NextResponse.json<ApiResponse<null>>(
        {
          success: false,
          message: "Forbidden: administrator access is required.",
          data: null,
        },
        { status: 403 },
      ),
    };
  }

  return { ok: true, adminId: dbUser.id };
}
