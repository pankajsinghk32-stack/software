import { NextResponse } from "next/server";
import { requireLecturerSession } from "@/lib/lecturer-auth";
import { validateRequestJson } from "@/lib/utils";
import { lecturerModuleSchema } from "@/lib/validations/assignment.schema";
import {
  deleteLecturerModule,
  updateLecturerModule,
} from "@/services/module.service";
import type { ApiResponse, LecturerModuleSummary } from "@/types";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(
  request: Request,
  context: RouteContext,
): Promise<NextResponse<ApiResponse<LecturerModuleSummary | null>>> {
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
      const removeFile = formData.get("removeFile") === "true";
      const hasDetails =
        formData.has("code") || formData.has("title") || formData.has("semester");

      if (!(fileField instanceof File) && !hasDetails && !removeFile) {
        return NextResponse.json(
          { success: false, message: "Please provide module changes or a file to upload.", data: null },
          { status: 400 },
        );
      }

      if (fileField instanceof File && fileField.size <= 0) {
        return NextResponse.json(
          { success: false, message: "Please select a non-empty file.", data: null },
          { status: 400 },
        );
      }

      let validatedFields: {
        code?: string;
        title?: string;
        description?: string;
        semester?: string;
      } = {};

      if (hasDetails) {
        const parsed = lecturerModuleSchema.safeParse({
          code: formData.get("code"),
          title: formData.get("title"),
          description: formData.get("description") || undefined,
          semester: formData.get("semester"),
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
        validatedFields = {
          ...parsed.data,
          description: parsed.data.description ?? "",
        };
      }

      const result = await updateLecturerModule(authCheck.lecturerId, id, {
        ...validatedFields,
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

    const validation = await validateRequestJson(request, lecturerModuleSchema);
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

    const result = await updateLecturerModule(authCheck.lecturerId, id, {
      ...validation.data,
      description: validation.data.description ?? "",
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
    console.error("Failed to update lecturer module:", error);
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
    const authCheck = await requireLecturerSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    const { id } = await context.params;
    const result = await deleteLecturerModule(authCheck.lecturerId, id);
    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        data: null,
      },
      { status: result.status },
    );
  } catch (error) {
    console.error("Failed to delete lecturer module:", error);
    return NextResponse.json(
      { success: false, message: "Failed to delete module.", data: null },
      { status: 500 },
    );
  }
}
