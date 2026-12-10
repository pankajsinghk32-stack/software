import { NextResponse } from "next/server";
import { requireStudentSession } from "@/lib/student-auth";
import { listStudentPublishedAssignments } from "@/services/student.service";
import type { ApiResponse, StudentAssignmentDetail } from "@/types";

export const runtime = "nodejs";

export async function GET(): Promise<
  NextResponse<ApiResponse<StudentAssignmentDetail[] | null>>
> {
  try {
    const authCheck = await requireStudentSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    const assignments = await listStudentPublishedAssignments(authCheck.studentId);
    return NextResponse.json(
      {
        success: true,
        message: "Assignments retrieved successfully.",
        data: assignments,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Failed to list student assignments:", error);
    return NextResponse.json(
      { success: false, message: "Failed to load assignments.", data: null },
      { status: 500 },
    );
  }
}
