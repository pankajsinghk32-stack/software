import { NextResponse } from "next/server";
import { requireLecturerSession } from "@/lib/lecturer-auth";
import { validateRequestJson } from "@/lib/utils";
import { lecturerModuleSchema } from "@/lib/validations/assignment.schema";
import { createLecturerModule, listLecturerModules } from "@/services/module.service";
import type { ApiResponse, LecturerModuleSummary } from "@/types";

export const runtime = "nodejs";

export async function GET(): Promise<NextResponse<ApiResponse<LecturerModuleSummary[] | null>>> {
  try {
    const authCheck = await requireLecturerSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    const modules = await listLecturerModules(authCheck.lecturerId);
    return NextResponse.json(
      {
        success: true,
        message: "Modules retrieved successfully.",
        data: modules,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Failed to list lecturer modules:", error);
    return NextResponse.json(
      { success: false, message: "Failed to load modules.", data: null },
      { status: 500 },
    );
  }
}

export async function POST(
  request: Request,
): Promise<NextResponse<ApiResponse<LecturerModuleSummary | null>>> {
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

      const result = await createLecturerModule(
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

    const result = await createLecturerModule(authCheck.lecturerId, validation.data);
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
    console.error("Failed to create lecturer module:", error);
    return NextResponse.json(
      { success: false, message: "Failed to create module.", data: null },
      { status: 500 },
    );
  }
}
