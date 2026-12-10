import { describe, expect, it } from "vitest";
import {
  MAX_MODULE_MATERIAL_BYTES,
  MAX_SUBMISSION_FILE_BYTES,
  formatFileBytes,
  sanitizeUploadFileName,
  validateClientMaterialFile,
  validateModuleMaterialMetadata,
  validateUploadMetadata,
} from "../src/lib/upload-validation";
import { studentSubmissionNotesSchema } from "../src/lib/validations/assignment.schema";

describe("Student file upload validation", () => {
  it("accepts valid coursework files within size limit", () => {
    const res = validateUploadMetadata({
      name: "Assignment Report (Final).pdf",
      size: 2048,
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.ext).toBe(".pdf");
      expect(res.safeName).toBe("Assignment_Report__Final_.pdf");
    }
  });

  it("rejects empty files, oversized files, and disallowed extensions", () => {
    expect(validateUploadMetadata({ name: "empty.pdf", size: 0 }).ok).toBe(false);
    expect(
      validateUploadMetadata({
        name: "huge.zip",
        size: MAX_SUBMISSION_FILE_BYTES + 1,
      }).ok,
    ).toBe(false);
    expect(validateUploadMetadata({ name: "malware.exe", size: 1024 }).ok).toBe(false);
    expect(validateUploadMetadata({ name: "script.js", size: 512 }).ok).toBe(false);
  });

  it("sanitizes path traversal attempts in file names", () => {
    expect(sanitizeUploadFileName("../../etc/passwd.txt")).toBe("passwd.txt");
  });

  it("validates submission notes schema", () => {
    expect(
      studentSubmissionNotesSchema.safeParse({
        assignmentId: "assign_1",
        notes: "Completed all sections.",
      }).success,
    ).toBe(true);
    expect(
      studentSubmissionNotesSchema.safeParse({
        assignmentId: "",
        notes: "Valid",
      }).success,
    ).toBe(false);
  });

  it("validates module material files including ppt, word, and images", () => {
    expect(validateModuleMaterialMetadata({ name: "slides.pptx", size: 4096 }).ok).toBe(true);
    expect(validateModuleMaterialMetadata({ name: "syllabus.docx", size: 2048 }).ok).toBe(true);
    expect(validateModuleMaterialMetadata({ name: "diagram.png", size: 1024 }).ok).toBe(true);
    expect(validateModuleMaterialMetadata({ name: "bad.exe", size: 512 }).ok).toBe(false);
    expect(
      validateModuleMaterialMetadata({
        name: "too_big.pptx",
        size: MAX_MODULE_MATERIAL_BYTES + 1,
      }).ok,
    ).toBe(false);
  });

  it("validates client attachment files and formats byte sizes", () => {
    expect(validateClientMaterialFile({ name: "notes.pdf", size: 1024 })).toBeNull();
    expect(validateClientMaterialFile({ name: "empty.pdf", size: 0 })).toMatch(/empty/i);
    expect(
      validateClientMaterialFile({
        name: "oversized.pdf",
        size: MAX_MODULE_MATERIAL_BYTES + 1,
      }),
    ).toMatch(/20 MB/i);
    expect(validateClientMaterialFile({ name: "bad.exe", size: 128 })).toMatch(
      /Unsupported file type/i,
    );
    expect(formatFileBytes(null)).toBe("");
    expect(formatFileBytes(512)).toBe("512 B");
    expect(formatFileBytes(2048)).toBe("2.0 KB");
    expect(formatFileBytes(3 * 1024 * 1024)).toBe("3.0 MB");
  });
});
