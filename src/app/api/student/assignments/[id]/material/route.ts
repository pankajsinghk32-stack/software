import { NextResponse } from "next/server";
import { requireStudentSession } from "@/lib/student-auth";
import { getStudentAssignmentMaterial } from "@/services/student.service";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const authCheck = await requireStudentSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    const url = new URL(request.url);
    const typeParam = url.searchParams.get("type");
    const mode =
      typeParam === "attachment"
        ? "attachment"
        : typeParam === "brief"
          ? "brief"
          : "auto";

    const { id } = await context.params;
    const material = await getStudentAssignmentMaterial(
      authCheck.studentId,
      id,
      mode,
    );

    if (!material.ok) {
      return NextResponse.json(
        { success: false, message: material.message, data: null },
        { status: material.status },
      );
    }

    const safeFileName = material.fileName.replace(/["\r\n]/g, "_");
    return new NextResponse(new Uint8Array(material.buffer), {
      status: 200,
      headers: {
        "Content-Type": material.mimeType,
        "Content-Disposition": `attachment; filename="${safeFileName}"`,
        "Content-Length": String(material.buffer.byteLength),
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Failed to download assignment material:", error);
    return NextResponse.json(
      { success: false, message: "Failed to download assignment material.", data: null },
      { status: 500 },
    );
  }
}
