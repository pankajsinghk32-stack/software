import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { validateRequestJson } from "@/lib/utils";
import { updateUserStatusSchema } from "@/lib/validations/auth.schema";
import { deleteUser, setUserActiveStatus } from "@/services/user.service";
import type { ApiResponse, UserSummary } from "@/types";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ id: string }>;
}

async function requireAdminSession(): Promise<
  | { ok: true; actorId: string }
  | { ok: false; error: NextResponse<ApiResponse<null>> }
> {
  const session = await auth();
  if (!session?.user) {
    return {
      ok: false,
      error: NextResponse.json<ApiResponse<null>>(
        { success: false, message: "Authentication required.", data: null },
        { status: 401 },
      ),
    };
  }
  if (session.user.role !== "ADMIN") {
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
  return { ok: true, actorId: session.user.id };
}

/**
 * PATCH /api/users/[id]
 * Activates or deactivates a Student or Lecturer account (Admin only).
 */
export async function PATCH(
  request: Request,
  context: RouteContext,
): Promise<NextResponse<ApiResponse<UserSummary | null>>> {
  try {
    const authCheck = await requireAdminSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    const validation = await validateRequestJson(request, updateUserStatusSchema);
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: validation.message,
          errors: validation.errors,
          data: null,
        },
        { status: 400 },
      );
    }

    const { id } = await context.params;
    const result = await setUserActiveStatus(
      id,
      validation.data.isActive,
      authCheck.actorId,
    );

    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        data: result.data ?? null,
      },
      { status: result.status },
    );
  } catch (error) {
    console.error("Failed to update user status:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to update user status.",
        data: null,
      },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/users/[id]
 * Deletes a Student or Lecturer account (Admin only).
 */
export async function DELETE(
  _request: Request,
  context: RouteContext,
): Promise<NextResponse<ApiResponse<null>>> {
  try {
    const authCheck = await requireAdminSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    const { id } = await context.params;
    const result = await deleteUser(id, authCheck.actorId);

    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        data: null,
      },
      { status: result.status },
    );
  } catch (error) {
    console.error("Failed to delete user:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to delete user account.",
        data: null,
      },
      { status: 500 },
    );
  }
}
