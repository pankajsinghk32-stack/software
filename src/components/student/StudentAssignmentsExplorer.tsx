"use client";

import { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { Calendar, Download, FileUp, User } from "lucide-react";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import type { StudentAssignmentDetail, StudentTrackingStatus } from "@/types";

const statusBadgeMap: Record<
  StudentTrackingStatus,
  { label: string; variant: BadgeVariant }
> = {
  PENDING: { label: "Pending", variant: "warning" },
  OVERDUE: { label: "Overdue", variant: "danger" },
  SUBMITTED: { label: "Submitted", variant: "info" },
  SUBMITTED_LATE: { label: "Submitted Late", variant: "warning" },
  GRADED: { label: "Graded", variant: "success" },
};

export interface StudentAssignmentsExplorerProps {
  assignments: StudentAssignmentDetail[];
}

export function StudentAssignmentsExplorer({
  assignments,
}: StudentAssignmentsExplorerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const filtered = assignments.filter((item) => {
    if (statusFilter !== "ALL" && item.trackingStatus !== statusFilter) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const matches =
        item.title.toLowerCase().includes(q) ||
        item.moduleCode.toLowerCase().includes(q) ||
        item.moduleTitle.toLowerCase().includes(q) ||
        item.lecturerName.toLowerCase().includes(q);
      if (!matches) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search assignments, modules, or lecturers..."
          aria-label="Search published assignments"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter assignments by status"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        >
          <option value="ALL">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="OVERDUE">Overdue</option>
          <option value="SUBMITTED">Submitted</option>
          <option value="SUBMITTED_LATE">Submitted Late</option>
          <option value="GRADED">Graded</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No published assignments match your filter.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((assignment) => {
            const status = statusBadgeMap[assignment.trackingStatus];

            return (
              <div
                key={assignment.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="info">{assignment.moduleCode}</Badge>
                      <span className="text-xs font-medium text-slate-500">
                        {assignment.maxScore} marks
                      </span>
                    </div>
                    <Badge variant={status.variant}>{status.label}</Badge>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      <Link
                        href={`/student/assignments/${assignment.id}`}
                        className="hover:text-indigo-700 hover:underline"
                      >
                        {assignment.title}
                      </Link>
                    </h3>
                    <p className="mt-1 line-clamp-3 text-sm text-slate-600">
                      {assignment.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      Due {format(new Date(assignment.dueDate), "MMM d, yyyy 'at' h:mm a")}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      {assignment.lecturerName}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {assignment.materialFileName && (
                      <a
                        href={`/api/student/assignments/${assignment.id}/material?type=attachment`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        Download Assignment Material
                      </a>
                    )}
                    <a
                      href={`/api/student/assignments/${assignment.id}/material?type=brief`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      Download Brief (.txt)
                    </a>
                  </div>

                  <Link
                    href={`/student/assignments/${assignment.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-800"
                  >
                    <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                    {assignment.submission ? "View Submission" : "Open & Submit"}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
