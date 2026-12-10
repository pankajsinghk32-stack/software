import { NextResponse } from "next/server";
import { requireLecturerSession } from "@/lib/lecturer-auth";
import { validateRequestJson } from "@/lib/utils";
import { lecturerFeedbackSchema } from "@/lib/validations/assignment.schema";
import { saveLecturerFeedback } from "@/services/submission.service";
import type { ApiResponse, LecturerFeedbackDetail } from "@/types";

export const runtime = "nodejs";

export async function POST(
  request: Request,
): Promise<NextResponse<ApiResponse<LecturerFeedbackDetail | null>>> {
  try {
    const authCheck = await requireLecturerSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    const validation = await validateRequestJson(request, lecturerFeedbackSchema);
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

    const result = await saveLecturerFeedback(authCheck.lecturerId, validation.data);
    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        data: result.data ?? null,
        errors: result.errors,
      },
      { status: result.status },
    );
  } catch (error) {
    console.error("Failed to save lecturer feedback:", error);
    return NextResponse.json(
      { success: false, message: "Failed to save feedback.", data: null },
      { status: 500 },
    );
  }
}
