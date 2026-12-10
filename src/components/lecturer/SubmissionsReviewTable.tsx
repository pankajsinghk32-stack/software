"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  MessageSquareText,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type {
  ApiResponse,
  LecturerAssignmentDetail,
  LecturerFeedbackDetail,
  LecturerSubmissionRecord,
} from "@/types";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export interface SubmissionsReviewTableProps {
  initialSubmissions: LecturerSubmissionRecord[];
  assignments: LecturerAssignmentDetail[];
  defaultStatusFilter?: string;
}

export function SubmissionsReviewTable({
  initialSubmissions,
  assignments,
  defaultStatusFilter = "ALL",
}: SubmissionsReviewTableProps) {
  const router = useRouter();
  const [submissions, setSubmissions] =
    useState<LecturerSubmissionRecord[]>(initialSubmissions);
  const [assignmentFilter, setAssignmentFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>(defaultStatusFilter);
  const [activeSubmissionId, setActiveSubmissionId] = useState<string | null>(null);
  const [scoreInput, setScoreInput] = useState<string>("");
  const [commentsInput, setCommentsInput] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const filtered = submissions.filter((sub) => {
    if (assignmentFilter !== "ALL" && sub.assignmentId !== assignmentFilter) {
      return false;
    }
    if (statusFilter === "PENDING_REVIEW") {
      return !sub.feedback;
    }
    if (statusFilter === "GRADED") {
      return Boolean(sub.feedback);
    }
    if (statusFilter === "LATE") {
      return sub.isLate;
    }
    if (statusFilter === "SUBMITTED") {
      return sub.status === "SUBMITTED";
    }
    return true;
  });

  const openReviewForm = (sub: LecturerSubmissionRecord) => {
    setFeedbackBanner(null);
    if (activeSubmissionId === sub.id) {
      setActiveSubmissionId(null);
      return;
    }
    setActiveSubmissionId(sub.id);
    setScoreInput(
      sub.feedback?.score !== null && sub.feedback?.score !== undefined
        ? String(sub.feedback.score)
        : "",
    );
    setCommentsInput(sub.feedback?.comments ?? "");
  };

  const handleSaveFeedback = async (sub: LecturerSubmissionRecord) => {
    setFeedbackBanner(null);

    const trimmedComments = commentsInput.trim();
    if (trimmedComments.length < 3) {
      setFeedbackBanner({
        type: "error",
        message: "Written feedback must be at least 3 characters.",
      });
      return;
    }

    let parsedScore: number | null = null;
    if (scoreInput.trim() !== "") {
      const numeric = Number(scoreInput);
      if (!Number.isInteger(numeric) || numeric < 0 || numeric > sub.maxScore) {
        setFeedbackBanner({
          type: "error",
          message: `Optional marks must be a whole number between 0 and ${sub.maxScore}.`,
        });
        return;
      }
      parsedScore = numeric;
    }

    setIsSaving(true);
    try {
      const response = await fetch("/api/lecturer/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId: sub.id,
          score: parsedScore,
          comments: trimmedComments,
        }),
      });

      const payload = (await response.json()) as ApiResponse<LecturerFeedbackDetail | null>;
      if (!response.ok || !payload.success || !payload.data) {
        setFeedbackBanner({
          type: "error",
          message: payload.message || "Unable to save feedback.",
        });
        return;
      }

      const savedFeedback = payload.data;
      setSubmissions((prev) =>
        prev.map((item) =>
          item.id === sub.id
            ? { ...item, status: "GRADED", feedback: savedFeedback }
            : item,
        ),
      );
      setActiveSubmissionId(null);
      setFeedbackBanner({
        type: "success",
        message: `Feedback saved for ${sub.studentName}.`,
      });
      router.refresh();
    } catch {
      setFeedbackBanner({
        type: "error",
        message: "An unexpected error occurred while saving feedback.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <select
          value={assignmentFilter}
          onChange={(e) => setAssignmentFilter(e.target.value)}
          aria-label="Filter submissions by assignment"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        >
          <option value="ALL">All Assignments</option>
          {assignments.map((a) => (
            <option key={a.id} value={a.id}>
              {a.moduleCode} — {a.title}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter submissions by status"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        >
          <option value="ALL">All Submission Statuses</option>
          <option value="PENDING_REVIEW">Awaiting Feedback</option>
          <option value="SUBMITTED">Submitted On Time</option>
          <option value="LATE">Submitted Late</option>
          <option value="GRADED">Reviewed / Graded</option>
        </select>
      </div>

      {feedbackBanner && (
        <div
          role={feedbackBanner.type === "error" ? "alert" : "status"}
          className={
            feedbackBanner.type === "error"
              ? "flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
              : "flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900"
          }
        >
          {feedbackBanner.type === "error" ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          )}
          <span>{feedbackBanner.message}</span>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No student submissions match the selected filters.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((sub) => {
            const isReviewOpen = activeSubmissionId === sub.id;

            return (
              <div
                key={sub.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="info">{sub.moduleCode}</Badge>
                      {sub.feedback ? (
                        <Badge variant="success">Reviewed</Badge>
                      ) : (
                        <Badge variant="warning">Awaiting Review</Badge>
                      )}
                      {sub.isLate ? (
                        <Badge variant="danger">Submitted Late</Badge>
                      ) : (
                        <Badge variant="default">On Time</Badge>
                      )}
                    </div>

                    <h3 className="text-base font-semibold text-slate-900">
                      {sub.studentName}{" "}
                      <span className="text-sm font-normal text-slate-500">
                        ({sub.studentEmail})
                      </span>
                    </h3>

                    <p className="text-sm text-slate-700">
                      Assignment:{" "}
                      <span className="font-medium text-slate-900">
                        {sub.assignmentTitle}
                      </span>
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        {sub.fileName} ({formatBytes(sub.fileSize)})
                      </span>
                      <span>
                        Submitted{" "}
                        {format(new Date(sub.submittedAt), "MMM d, yyyy 'at' h:mm a")}
                      </span>
                    </div>

                    {sub.notes && (
                      <p className="pt-1 text-xs text-slate-600">
                        Student note: &ldquo;{sub.notes}&rdquo;
                      </p>
                    )}

                    {sub.feedback && !isReviewOpen && (
                      <div className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-950">
                        <div className="flex items-center justify-between font-semibold">
                          <span>Lecturer Feedback</span>
                          <span>
                            {sub.feedback.score !== null
                              ? `Marks: ${sub.feedback.score} / ${sub.maxScore}`
                              : "Comments only (no marks)"}
                          </span>
                        </div>
                        <p className="mt-1 text-emerald-900">{sub.feedback.comments}</p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                    <a
                      href={`/api/lecturer/submissions/${sub.id}/download`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      Download File
                    </a>

                    <Button
                      type="button"
                      variant={sub.feedback ? "outline" : "primary"}
                      size="sm"
                      onClick={() => openReviewForm(sub)}
                    >
                      <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                      {sub.feedback ? "Edit Feedback" : "Review & Feedback"}
                    </Button>
                  </div>
                </div>

                {isReviewOpen && (
                  <div className="mt-4 space-y-4 border-t border-slate-200 pt-4">
                    <div className="grid gap-4 sm:grid-cols-3">
                      <Input
                        label={`Marks (Optional, max ${sub.maxScore})`}
                        type="number"
                        min={0}
                        max={sub.maxScore}
                        placeholder="Leave blank if ungraded"
                        value={scoreInput}
                        onChange={(e) => setScoreInput(e.target.value)}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor={`feedback-comments-${sub.id}`}
                        className="block text-sm font-medium text-slate-700"
                      >
                        Written Feedback
                      </label>
                      <textarea
                        id={`feedback-comments-${sub.id}`}
                        rows={3}
                        value={commentsInput}
                        onChange={(e) => setCommentsInput(e.target.value)}
                        placeholder="Write constructive academic feedback on this submission..."
                        className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        isLoading={isSaving}
                        onClick={() => handleSaveFeedback(sub)}
                      >
                        Save Feedback
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isSaving}
                        onClick={() => setActiveSubmissionId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
