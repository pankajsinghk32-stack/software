import { NextResponse } from "next/server";
import { requireStudentSession } from "@/lib/student-auth";
import { prisma } from "@/lib/prisma";
import { validateRequestJson } from "@/lib/utils";
import { lecturerProfileSchema } from "@/lib/validations/assignment.schema";
import type { ApiResponse } from "@/types";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
): Promise<NextResponse<ApiResponse<{ fullName: string } | null>>> {
  try {
    const authCheck = await requireStudentSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    const validation = await validateRequestJson(request, lecturerProfileSchema);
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

    const trimmedName = validation.data.fullName.trim();
    const updated = await prisma.user.update({
      where: { id: authCheck.studentId },
      data: { fullName: trimmedName, name: trimmedName },
      select: { fullName: true },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Profile updated successfully.",
        data: updated,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Failed to update student profile:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update profile.", data: null },
      { status: 500 },
    );
  }
}
