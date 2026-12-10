import { NextResponse } from "next/server";
import { requireLecturerSession } from "@/lib/lecturer-auth";
import { validateRequestJson } from "@/lib/utils";
import { lecturerCreateAssignmentSchema } from "@/lib/validations/assignment.schema";
import {
  createLecturerAssignment,
  listLecturerAssignments,
} from "@/services/assignment.service";
import type { ApiResponse, LecturerAssignmentDetail } from "@/types";

export const runtime = "nodejs";

export async function GET(
  request: Request,
): Promise<NextResponse<ApiResponse<LecturerAssignmentDetail[] | null>>> {
  try {
    const authCheck = await requireLecturerSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    const url = new URL(request.url);
    const moduleId = url.searchParams.get("moduleId") ?? undefined;
    const status = url.searchParams.get("status") ?? undefined;

    const assignments = await listLecturerAssignments(authCheck.lecturerId, {
      moduleId,
      status,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Assignments retrieved successfully.",
        data: assignments,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Failed to list lecturer assignments:", error);
    return NextResponse.json(
      { success: false, message: "Failed to load assignments.", data: null },
      { status: 500 },
    );
  }
}

export async function POST(
  request: Request,
): Promise<NextResponse<ApiResponse<LecturerAssignmentDetail | null>>> {
  try {
    const authCheck = await requireLecturerSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("multipart/form-data")) {
      let formData: FormData;
      try {
        formData = await request.formData();
      } catch {
        return NextResponse.json(
          { success: false, message: "Invalid multipart form data.", data: null },
          { status: 400 },
        );
      }

      const fileField = formData.get("file");
      let materialFile: File | null = null;
      if (fileField instanceof File && fileField.name && fileField.size > 0) {
        materialFile = fileField;
      } else if (fileField instanceof File && fileField.name && fileField.size === 0) {
        return NextResponse.json(
          {
            success: false,
            message: "The selected file is empty.",
            errors: { file: ["The selected file is empty."] },
            data: null,
          },
          { status: 400 },
        );
      }

      const parsed = lecturerCreateAssignmentSchema.safeParse({
        moduleId: formData.get("moduleId"),
        title: formData.get("title"),
        description: formData.get("description"),
        dueDate: formData.get("dueDate"),
        maxScore: Number(formData.get("maxScore")),
        publishNow: formData.get("publishNow") === "true",
      });

      if (!parsed.success) {
        const errors: Record<string, string[]> = {};
        for (const issue of parsed.error.issues) {
          const field = issue.path.length > 0 ? issue.path.join(".") : "_root";
          errors[field] = [...(errors[field] ?? []), issue.message];
        }
        return NextResponse.json(
          {
            success: false,
            message: "Validation failed.",
            errors,
            data: null,
          },
          { status: 400 },
        );
      }

      const result = await createLecturerAssignment(
        authCheck.lecturerId,
        parsed.data,
        materialFile,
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
    }

    const validation = await validateRequestJson(request, lecturerCreateAssignmentSchema);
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

    const result = await createLecturerAssignment(authCheck.lecturerId, validation.data);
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
    console.error("Failed to create lecturer assignment:", error);
    return NextResponse.json(
      { success: false, message: "Failed to create assignment.", data: null },
      { status: 500 },
    );
  }
}
