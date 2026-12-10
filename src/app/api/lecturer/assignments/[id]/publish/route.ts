import { NextResponse } from "next/server";
import { requireLecturerSession } from "@/lib/lecturer-auth";
import { validateRequestJson } from "@/lib/utils";
import { lecturerPublishAssignmentSchema } from "@/lib/validations/assignment.schema";
import { setLecturerAssignmentPublishState } from "@/services/assignment.service";
import type { ApiResponse, LecturerAssignmentDetail } from "@/types";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse<ApiResponse<LecturerAssignmentDetail | null>>> {
  try {
    const authCheck = await requireLecturerSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    const validation = await validateRequestJson(request, lecturerPublishAssignmentSchema);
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
    const result = await setLecturerAssignmentPublishState(
      authCheck.lecturerId,
      id,
      validation.data.publish,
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
    console.error("Failed to update publish status:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update publish status.", data: null },
      { status: 500 },
    );
  }
}
