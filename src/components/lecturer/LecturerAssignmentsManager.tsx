"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Eye,
  Globe,
  Lock,
  Pencil,
  Trash2,
} from "lucide-react";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type {
  ApiResponse,
  ComputedAssignmentStatus,
  LecturerAssignmentDetail,
  LecturerModuleSummary,
} from "@/types";

const statusBadgeMap: Record<
  ComputedAssignmentStatus,
  { label: string; variant: BadgeVariant }
> = {
  ACTIVE: { label: "Published · Active", variant: "success" },
  DRAFT: { label: "Draft", variant: "default" },
  OVERDUE: { label: "Overdue", variant: "danger" },
};

export interface LecturerAssignmentsManagerProps {
  initialAssignments: LecturerAssignmentDetail[];
  modules: LecturerModuleSummary[];
}

export function LecturerAssignmentsManager({
  initialAssignments,
  modules,
}: LecturerAssignmentsManagerProps) {
  const router = useRouter();
  const [assignments, setAssignments] =
    useState<LecturerAssignmentDetail[]>(initialAssignments);
  const [moduleFilter, setModuleFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const filtered = assignments.filter((item) => {
    if (moduleFilter !== "ALL" && item.moduleId !== moduleFilter) return false;
    if (statusFilter !== "ALL" && item.computedStatus !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const matches =
        item.title.toLowerCase().includes(q) ||
        item.moduleCode.toLowerCase().includes(q) ||
        item.moduleTitle.toLowerCase().includes(q);
      if (!matches) return false;
    }
    return true;
  });

  const handleTogglePublish = async (assignment: LecturerAssignmentDetail) => {
    setFeedback(null);
    setConfirmDeleteId(null);
    setBusyId(assignment.id);

    try {
      const publish = assignment.publishStatus !== "PUBLISHED";
      const response = await fetch(
        `/api/lecturer/assignments/${assignment.id}/publish`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ publish }),
        },
      );
      const payload = (await response.json()) as ApiResponse<LecturerAssignmentDetail | null>;
      if (!response.ok || !payload.success || !payload.data) {
        setFeedback({
          type: "error",
          message: payload.message || "Unable to update publish status.",
        });
        return;
      }

      const updated = payload.data;
      setAssignments((prev) =>
        prev.map((a) => (a.id === updated.id ? updated : a)),
      );
      setFeedback({
        type: "success",
        message: payload.message,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "An error occurred while updating publish status.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (assignment: LecturerAssignmentDetail) => {
    setFeedback(null);
    setBusyId(assignment.id);

    try {
      const response = await fetch(`/api/lecturer/assignments/${assignment.id}`, {
        method: "DELETE",
      });
      const payload = (await response.json()) as ApiResponse<null>;
      if (!response.ok || !payload.success) {
        setFeedback({
          type: "error",
          message: payload.message || "Unable to delete assignment.",
        });
        return;
      }

      setAssignments((prev) => prev.filter((a) => a.id !== assignment.id));
      setConfirmDeleteId(null);
      setFeedback({
        type: "success",
        message: `"${assignment.title}" has been deleted.`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "An error occurred while deleting the assignment.",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search assignments or modules..."
          aria-label="Search assignments"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />

        <select
          value={moduleFilter}
          onChange={(e) => setModuleFilter(e.target.value)}
          aria-label="Filter by module"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        >
          <option value="ALL">All Assigned Modules</option>
          {modules.map((mod) => (
            <option key={mod.id} value={mod.id}>
              {mod.code} — {mod.title}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Published · Active</option>
          <option value="DRAFT">Draft</option>
          <option value="OVERDUE">Overdue</option>
        </select>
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

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-700">
            No assignments match your current filter.
          </p>
          <Link
            href="/lecturer/assignments/new"
            className="mt-3 inline-flex items-center rounded-lg bg-indigo-700 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-800"
          >
            Create Assignment
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((assignment) => {
            const badge = statusBadgeMap[assignment.computedStatus];
            const isBusy = busyId === assignment.id;
            const isConfirming = confirmDeleteId === assignment.id;

            return (
              <div
                key={assignment.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="info">{assignment.moduleCode}</Badge>
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                      <span className="text-xs font-medium text-slate-500">
                        Max {assignment.maxScore} marks
                      </span>
                    </div>

                    <h3 className="text-base font-semibold text-slate-900">
                      <Link
                        href={`/lecturer/assignments/${assignment.id}`}
                        className="hover:text-indigo-700 hover:underline"
                      >
                        {assignment.title}
                      </Link>
                    </h3>

                    <p className="line-clamp-2 text-sm text-slate-600">
                      {assignment.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        Due {format(new Date(assignment.dueDate), "MMM d, yyyy 'at' h:mm a")}
                      </span>
                      <span>
                        Submitted:{" "}
                        <strong className="text-slate-800">{assignment.submissionCount}</strong>
                        {assignment.lateSubmissionCount > 0 && (
                          <span className="text-amber-700">
                            {" "}
                            ({assignment.lateSubmissionCount} late)
                          </span>
                        )}
                      </span>
                      <span>
                        Pending:{" "}
                        <strong className="text-slate-800">
                          {assignment.pendingStudentCount}
                        </strong>
                      </span>
                      {assignment.overdueStudentCount > 0 && (
                        <span className="font-medium text-rose-600">
                          Overdue: {assignment.overdueStudentCount}
                        </span>
                      )}
                      <span>
                        Needs Review:{" "}
                        <strong className="text-slate-800">
                          {assignment.pendingReviewCount}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                    <Link
                      href={`/lecturer/assignments/${assignment.id}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      Track &amp; View
                    </Link>

                    <Link
                      href={`/lecturer/assignments/${assignment.id}?edit=1`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </Link>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      isLoading={isBusy}
                      onClick={() => handleTogglePublish(assignment)}
                    >
                      {assignment.publishStatus === "PUBLISHED" ? (
                        <>
                          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                          Unpublish
                        </>
                      ) : (
                        <>
                          <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                          Publish
                        </>
                      )}
                    </Button>

                    {isConfirming ? (
                      <>
                        <Button
                          type="button"
                          variant="danger"
                          size="sm"
                          isLoading={isBusy}
                          onClick={() => handleDelete(assignment)}
                        >
                          Confirm Delete
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </Button>
                      </>
                    ) : (
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(assignment.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delete
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
