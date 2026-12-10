import { NextResponse } from "next/server";
import { requireLecturerSession } from "@/lib/lecturer-auth";
import { listLecturerSubmissions } from "@/services/submission.service";
import type { ApiResponse, LecturerSubmissionRecord } from "@/types";

export const runtime = "nodejs";

export async function GET(
  request: Request,
): Promise<NextResponse<ApiResponse<LecturerSubmissionRecord[] | null>>> {
  try {
    const authCheck = await requireLecturerSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    const url = new URL(request.url);
    const assignmentId = url.searchParams.get("assignmentId") ?? undefined;
    const moduleId = url.searchParams.get("moduleId") ?? undefined;
    const status = url.searchParams.get("status") ?? undefined;

    const submissions = await listLecturerSubmissions(authCheck.lecturerId, {
      assignmentId,
      moduleId,
      status,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Submissions retrieved successfully.",
        data: submissions,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Failed to list lecturer submissions:", error);
    return NextResponse.json(
      { success: false, message: "Failed to load submissions.", data: null },
      { status: 500 },
    );
  }
}
