import type {
  AssignmentPublishStatus,
  ComputedAssignmentStatus,
  StudentTrackingStatus,
} from "@/types";

export function computeAssignmentStatus(
  publishStatus: AssignmentPublishStatus,
  dueDate: Date,
  now: Date = new Date(),
): ComputedAssignmentStatus {
  if (publishStatus === "DRAFT") {
    return "DRAFT";
  }
  return dueDate.getTime() < now.getTime() ? "OVERDUE" : "ACTIVE";
}

export function computeStudentTrackingStatus(params: {
  dueDate: Date;
  submission: {
    submittedAt: Date;
    status: "SUBMITTED" | "LATE" | "GRADED";
    hasFeedback: boolean;
  } | null;
  now?: Date;
}): StudentTrackingStatus {
  const now = params.now ?? new Date();
  if (!params.submission) {
    return now.getTime() > params.dueDate.getTime() ? "OVERDUE" : "PENDING";
  }
  if (params.submission.status === "GRADED" || params.submission.hasFeedback) {
    return "GRADED";
  }
  if (
    params.submission.status === "LATE" ||
    params.submission.submittedAt.getTime() > params.dueDate.getTime()
  ) {
    return "SUBMITTED_LATE";
  }
  return "SUBMITTED";
}
