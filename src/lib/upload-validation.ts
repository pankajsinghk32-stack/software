import path from "node:path";

export const ALLOWED_SUBMISSION_EXTENSIONS = [
  ".pdf",
  ".doc",
  ".docx",
  ".zip",
  ".txt",
  ".md",
  ".ppt",
  ".pptx",
] as const;

export const ALLOWED_MODULE_MATERIAL_EXTENSIONS = [
  ".pdf",
  ".doc",
  ".docx",
  ".ppt",
  ".pptx",
  ".xls",
  ".xlsx",
  ".txt",
  ".md",
  ".csv",
  ".zip",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
] as const;

export const MAX_SUBMISSION_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_MODULE_MATERIAL_BYTES = 20 * 1024 * 1024; // 20 MB

export function sanitizeUploadFileName(rawName: string): string {
  const base = path.basename(rawName.trim());
  const sanitized = base.replace(/[^a-zA-Z0-9._-]/g, "_");
  return sanitized || "submission.bin";
}

function validateFileWithPolicy(
  file: { name: string; size: number },
  allowedExtensions: readonly string[],
  maxBytes: number,
  maxSizeLabel: string,
): { ok: true; safeName: string; ext: string } | { ok: false; message: string } {
  if (!file.name || file.size <= 0) {
    return { ok: false, message: "Please attach a non-empty file." };
  }

  if (file.size > maxBytes) {
    return {
      ok: false,
      message: `Uploaded file cannot exceed ${maxSizeLabel}.`,
    };
  }

  const safeName = sanitizeUploadFileName(file.name);
  const ext = path.extname(safeName).toLowerCase();
  if (!allowedExtensions.includes(ext)) {
    return {
      ok: false,
      message: `Unsupported file type "${ext || "unknown"}". Allowed formats: ${allowedExtensions.join(", ")}.`,
    };
  }

  return { ok: true, safeName, ext };
}

export function validateUploadMetadata(file: {
  name: string;
  size: number;
}): { ok: true; safeName: string; ext: string } | { ok: false; message: string } {
  return validateFileWithPolicy(
    file,
    ALLOWED_SUBMISSION_EXTENSIONS,
    MAX_SUBMISSION_FILE_BYTES,
    "10 MB",
  );
}

export function validateModuleMaterialMetadata(file: {
  name: string;
  size: number;
}): { ok: true; safeName: string; ext: string } | { ok: false; message: string } {
  return validateFileWithPolicy(
    file,
    ALLOWED_MODULE_MATERIAL_EXTENSIONS,
    MAX_MODULE_MATERIAL_BYTES,
    "20 MB",
  );
}

/**
 * Browser-safe client validation for module/assignment attachment files.
 */
export function validateClientMaterialFile(file: {
  name: string;
  size: number;
}): string | null {
  if (file.size <= 0) {
    return "The selected file is empty.";
  }
  if (file.size > MAX_MODULE_MATERIAL_BYTES) {
    return "Uploaded file cannot exceed 20 MB.";
  }
  const lower = file.name.toLowerCase();
  const validExt = ALLOWED_MODULE_MATERIAL_EXTENSIONS.some((ext) =>
    lower.endsWith(ext),
  );
  if (!validExt) {
    return `Unsupported file type. Allowed formats: ${ALLOWED_MODULE_MATERIAL_EXTENSIONS.join(", ")}.`;
  }
  return null;
}

/**
 * Formats a byte count into a compact human-readable label.
 */
export function formatFileBytes(bytes: number | null): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
