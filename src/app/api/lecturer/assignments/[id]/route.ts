import { NextResponse } from "next/server";
import { requireLecturerSession } from "@/lib/lecturer-auth";
import { validateRequestJson } from "@/lib/utils";
import { lecturerUpdateAssignmentSchema } from "@/lib/validations/assignment.schema";
import {
  deleteLecturerAssignment,
  getLecturerAssignmentDetail,
  updateLecturerAssignment,
} from "@/services/assignment.service";
import type {
  ApiResponse,
  AssignmentStudentTrackingRow,
  LecturerAssignmentDetail,
} from "@/types";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  _request: Request,
  context: RouteContext,
): Promise<
  NextResponse<
    ApiResponse<{
      assignment: LecturerAssignmentDetail;
      trackingRows: AssignmentStudentTrackingRow[];
    } | null>
  >
> {
  try {
    const authCheck = await requireLecturerSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    const { id } = await context.params;
    const detail = await getLecturerAssignmentDetail(authCheck.lecturerId, id);

    if (!detail) {
      return NextResponse.json(
        {
          success: false,
          message: "Assignment not found or you do not have access to it.",
          data: null,
        },
        { status: 404 },
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Assignment retrieved successfully.",
        data: detail,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Failed to load lecturer assignment:", error);
    return NextResponse.json(
      { success: false, message: "Failed to load assignment.", data: null },
      { status: 500 },
    );
  }
}

export async function PATCH(
  request: Request,
  context: RouteContext,
): Promise<NextResponse<ApiResponse<LecturerAssignmentDetail | null>>> {
  try {
    const authCheck = await requireLecturerSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    const { id } = await context.params;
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

      const removeFile = formData.get("removeFile") === "true";
      const statusRaw = formData.get("status");

      const parsed = lecturerUpdateAssignmentSchema.safeParse({
        moduleId: formData.get("moduleId"),
        title: formData.get("title"),
        description: formData.get("description"),
        dueDate: formData.get("dueDate"),
        maxScore: Number(formData.get("maxScore")),
        status: statusRaw === "DRAFT" || statusRaw === "PUBLISHED" ? statusRaw : undefined,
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

      const result = await updateLecturerAssignment(
        authCheck.lecturerId,
        id,
        parsed.data,
        { materialFile, removeFile },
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

    const validation = await validateRequestJson(request, lecturerUpdateAssignmentSchema);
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

    const result = await updateLecturerAssignment(
      authCheck.lecturerId,
      id,
      validation.data,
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
    console.error("Failed to update lecturer assignment:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update assignment.", data: null },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  context: RouteContext,
): Promise<NextResponse<ApiResponse<null>>> {
  try {
    const authCheck = await requireLecturerSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    const { id } = await context.params;
    const result = await deleteLecturerAssignment(authCheck.lecturerId, id);

    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        data: null,
      },
      { status: result.status },
    );
  } catch (error) {
    console.error("Failed to delete lecturer assignment:", error);
    return NextResponse.json(
      { success: false, message: "Failed to delete assignment.", data: null },
      { status: 500 },
    );
  }
}
