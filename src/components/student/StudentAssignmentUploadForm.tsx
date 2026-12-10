"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, FileUp } from "lucide-react";
import {
  ALLOWED_SUBMISSION_EXTENSIONS,
  MAX_SUBMISSION_FILE_BYTES,
} from "@/lib/validations/assignment.schema";
import { Button } from "@/components/ui/Button";
import type { ApiResponse, StudentSubmissionDetail } from "@/types";

export interface StudentAssignmentUploadFormProps {
  assignmentId: string;
  existingSubmission: StudentSubmissionDetail | null;
}

export function StudentAssignmentUploadForm({
  assignmentId,
  existingSubmission,
}: StudentAssignmentUploadFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [notes, setNotes] = useState<string>(existingSubmission?.notes ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  if (existingSubmission && (existingSubmission.status === "GRADED" || existingSubmission.feedback)) {
    return (
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
        <p className="font-semibold">Submission Graded</p>
        <p className="mt-1 text-emerald-900">
          Your submission (<span className="font-medium">{existingSubmission.fileName}</span>) has
          already been reviewed and graded by your lecturer, so new uploads are locked.
        </p>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedback(null);

    if (!selectedFile) {
      setFeedback({
        type: "error",
        message: "Please select a completed assignment file to upload.",
      });
      return;
    }

    if (selectedFile.size <= 0) {
      setFeedback({
        type: "error",
        message: "The selected file is empty. Please choose a valid file.",
      });
      return;
    }

    if (selectedFile.size > MAX_SUBMISSION_FILE_BYTES) {
      setFeedback({
        type: "error",
        message: "File size exceeds the 10 MB limit.",
      });
      return;
    }

    const lowerName = selectedFile.name.toLowerCase();
    const hasValidExt = ALLOWED_SUBMISSION_EXTENSIONS.some((ext) =>
      lowerName.endsWith(ext),
    );
    if (!hasValidExt) {
      setFeedback({
        type: "error",
        message: `Unsupported file type. Allowed formats: ${ALLOWED_SUBMISSION_EXTENSIONS.join(", ")}.`,
      });
      return;
    }

    if (notes.trim().length > 1000) {
      setFeedback({
        type: "error",
        message: "Submission notes cannot exceed 1000 characters.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("assignmentId", assignmentId);
      formData.append("notes", notes.trim());
      formData.append("file", selectedFile);

      const response = await fetch("/api/student/submissions", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as ApiResponse<StudentSubmissionDetail | null>;
      if (!response.ok || !payload.success) {
        setFeedback({
          type: "error",
          message: payload.message || "Unable to upload assignment file.",
        });
        return;
      }

      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setFeedback({
        type: "success",
        message: payload.message,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "An unexpected error occurred while uploading your file.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <label
          htmlFor="submission-file"
          className="block text-sm font-medium text-slate-700"
        >
          {existingSubmission ? "Replace Uploaded File" : "Upload Completed File"}
        </label>
        <input
          ref={fileInputRef}
          id="submission-file"
          type="file"
          accept={ALLOWED_SUBMISSION_EXTENSIONS.join(",")}
          onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
          className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 file:mr-4 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
        />
        <p className="text-xs text-slate-500">
          Allowed formats: {ALLOWED_SUBMISSION_EXTENSIONS.join(", ")} · Max size: 10 MB.
        </p>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="submission-notes"
          className="block text-sm font-medium text-slate-700"
        >
          Submission Notes (Optional)
        </label>
        <textarea
          id="submission-notes"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Add any brief comments for your lecturer..."
          className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
      </div>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={
            feedback.type === "error"
              ? "flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
              : "flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900"
          }
        >
          {feedback.type === "error" ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <Button type="submit" isLoading={isSubmitting}>
        <FileUp className="h-4 w-4" aria-hidden="true" />
        {existingSubmission ? "Update Submission" : "Submit Assignment"}
      </Button>
    </form>
  );
}
