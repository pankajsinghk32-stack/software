import { NextResponse } from "next/server";
import { requireStudentSession } from "@/lib/student-auth";
import { listStudentEnrolledModules } from "@/services/student.service";
import type { ApiResponse, StudentModuleSummary } from "@/types";

export const runtime = "nodejs";

export async function GET(): Promise<
  NextResponse<ApiResponse<StudentModuleSummary[] | null>>
> {
  try {
    const authCheck = await requireStudentSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    const modules = await listStudentEnrolledModules(authCheck.studentId);
    return NextResponse.json(
      {
        success: true,
        message: "Enrolled modules retrieved successfully.",
        data: modules,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Failed to list enrolled modules:", error);
    return NextResponse.json(
      { success: false, message: "Failed to load enrolled modules.", data: null },
      { status: 500 },
    );
  }
}
