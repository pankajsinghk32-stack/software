import { NextResponse } from "next/server";
import { requireStudentSession } from "@/lib/student-auth";
import {
  listStudentSubmissions,
  submitStudentAssignment,
} from "@/services/student.service";
import type { ApiResponse, StudentSubmissionDetail } from "@/types";

export const runtime = "nodejs";

export async function GET(): Promise<
  NextResponse<ApiResponse<StudentSubmissionDetail[] | null>>
> {
  try {
    const authCheck = await requireStudentSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    const submissions = await listStudentSubmissions(authCheck.studentId);
    return NextResponse.json(
      {
        success: true,
        message: "Submissions retrieved successfully.",
        data: submissions,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Failed to list student submissions:", error);
    return NextResponse.json(
      { success: false, message: "Failed to load submissions.", data: null },
      { status: 500 },
    );
  }
}

export async function POST(
  request: Request,
): Promise<NextResponse<ApiResponse<StudentSubmissionDetail | null>>> {
  try {
    const authCheck = await requireStudentSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid upload payload. Please submit multipart form data.",
          data: null,
        },
        { status: 400 },
      );
    }

    const assignmentId = formData.get("assignmentId");
    const notes = formData.get("notes");
    const file = formData.get("file");

    if (typeof assignmentId !== "string" || !assignmentId.trim()) {
      return NextResponse.json(
        {
          success: false,
          message: "Assignment ID is required.",
          errors: { assignmentId: ["Assignment ID is required."] },
          data: null,
        },
        { status: 400 },
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          success: false,
          message: "Please select an assignment file to upload.",
          errors: { file: ["Please select an assignment file to upload."] },
          data: null,
        },
        { status: 400 },
      );
    }

    const result = await submitStudentAssignment(authCheck.studentId, {
      assignmentId,
      notes: typeof notes === "string" ? notes : undefined,
      file,
    });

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
    console.error("Failed to upload student submission:", error);
    return NextResponse.json(
      { success: false, message: "Failed to upload submission.", data: null },
      { status: 500 },
    );
  }
}
