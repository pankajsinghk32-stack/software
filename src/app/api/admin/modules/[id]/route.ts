import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-auth";
import { validateRequestJson } from "@/lib/utils";
import { adminReassignModuleSchema } from "@/lib/validations/assignment.schema";
import {
  deleteModuleAsAdmin,
  updateModuleAsAdmin,
} from "@/services/module.service";
import type { AdminModuleSummary, ApiResponse } from "@/types";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(
  request: Request,
  context: RouteContext,
): Promise<NextResponse<ApiResponse<AdminModuleSummary | null>>> {
  try {
    const authCheck = await requireAdminSession();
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
      const lecturerField = formData.get("lecturerId");
      const removeFile = formData.get("removeFile") === "true";

      if (!(fileField instanceof File) && typeof lecturerField !== "string" && !removeFile) {
        return NextResponse.json(
          { success: false, message: "Please select a file or lecturer to update.", data: null },
          { status: 400 },
        );
      }

      if (fileField instanceof File && fileField.size <= 0) {
        return NextResponse.json(
          { success: false, message: "Please select a non-empty file.", data: null },
          { status: 400 },
        );
      }

      const result = await updateModuleAsAdmin(id, {
        lecturerId:
          typeof lecturerField === "string" && lecturerField.trim()
            ? lecturerField.trim()
            : undefined,
        materialFile: fileField instanceof File ? fileField : null,
        removeFile,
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
    }

    const validation = await validateRequestJson(request, adminReassignModuleSchema);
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

    const result = await updateModuleAsAdmin(id, {
      lecturerId: validation.data.lecturerId,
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
    console.error("Failed to update module:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update module.", data: null },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  context: RouteContext,
): Promise<NextResponse<ApiResponse<null>>> {
  try {
    const authCheck = await requireAdminSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    const { id } = await context.params;
    const result = await deleteModuleAsAdmin(id);
    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        data: null,
      },
      { status: result.status },
    );
  } catch (error) {
    console.error("Failed to delete module:", error);
    return NextResponse.json(
      { success: false, message: "Failed to delete module.", data: null },
      { status: 500 },
    );
  }
}
