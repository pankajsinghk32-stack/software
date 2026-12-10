import { NextResponse } from "next/server";
import { requireLecturerSession } from "@/lib/lecturer-auth";
import { validateRequestJson } from "@/lib/utils";
import { enrollStudentSchema } from "@/lib/validations/assignment.schema";
import {
  enrollStudentInLecturerModule,
  unenrollStudentFromLecturerModule,
} from "@/services/module.service";
import type { ApiResponse, EnrolledStudentSummary } from "@/types";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse<ApiResponse<EnrolledStudentSummary | null>>> {
  try {
    const authCheck = await requireLecturerSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    const validation = await validateRequestJson(request, enrollStudentSchema);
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
    const result = await enrollStudentInLecturerModule(
      authCheck.lecturerId,
      id,
      validation.data.email,
    );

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
    console.error("Failed to enroll student:", error);
    return NextResponse.json(
      { success: false, message: "Failed to enroll student.", data: null },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse<ApiResponse<null>>> {
  try {
    const authCheck = await requireLecturerSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    const url = new URL(request.url);
    const studentId = url.searchParams.get("studentId")?.trim();
    if (!studentId) {
      return NextResponse.json(
        { success: false, message: "Student ID is required.", data: null },
        { status: 400 },
      );
    }

    const { id } = await context.params;
    const result = await unenrollStudentFromLecturerModule(
      authCheck.lecturerId,
      id,
      studentId,
    );

    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        data: null,
      },
      { status: result.status },
    );
  } catch (error) {
    console.error("Failed to remove student from module:", error);
    return NextResponse.json(
      { success: false, message: "Failed to remove student.", data: null },
      { status: 500 },
    );
  }
}
