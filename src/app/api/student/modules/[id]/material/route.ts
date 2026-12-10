import { NextResponse } from "next/server";
import { requireStudentSession } from "@/lib/student-auth";
import { getStudentModuleMaterial } from "@/services/student.service";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const authCheck = await requireStudentSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    const { id } = await context.params;
    const fileResult = await getStudentModuleMaterial(authCheck.studentId, id);

    if (!fileResult.ok) {
      return NextResponse.json(
        { success: false, message: fileResult.message, data: null },
        { status: fileResult.status },
      );
    }

    const safeFileName = fileResult.fileName.replace(/["\r\n]/g, "_");
    return new NextResponse(new Uint8Array(fileResult.buffer), {
      status: 200,
      headers: {
        "Content-Type": fileResult.mimeType,
        "Content-Disposition": `attachment; filename="${safeFileName}"`,
        "Content-Length": String(fileResult.buffer.byteLength),
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Failed to download student module material:", error);
    return NextResponse.json(
      { success: false, message: "Failed to download module material.", data: null },
      { status: 500 },
    );
  }
}
