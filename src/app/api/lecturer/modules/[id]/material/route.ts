import { NextResponse } from "next/server";
import { requireLecturerSession } from "@/lib/lecturer-auth";
import { getModuleMaterialFile } from "@/services/module.service";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const authCheck = await requireLecturerSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    const { id } = await context.params;
    const fileResult = await getModuleMaterialFile(id, {
      lecturerId: authCheck.lecturerId,
    });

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
    console.error("Failed to download module material for lecturer:", error);
    return NextResponse.json(
      { success: false, message: "Failed to download module file.", data: null },
      { status: 500 },
    );
  }
}
