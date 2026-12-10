import fs from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import type {
  CreateFeedbackInput,
  CreateSubmissionInput,
  LecturerFeedbackInput,
} from "@/lib/validations/assignment.schema";
import type { ServicePlaceholderResult } from "@/services/assignment.service";
import type { ServiceResult } from "@/services/user.service";
import type {
  FeedbackSummary,
  LecturerFeedbackDetail,
  LecturerSubmissionRecord,
  SubmissionSummary,
} from "@/types";

/**
 * Server-side business logic for student submissions and lecturer feedback.
 */

export async function listSubmissions(): Promise<ServicePlaceholderResult<SubmissionSummary[]>> {
  return {
    implemented: false,
    message: "Submissions endpoint placeholder: database connection is not configured yet.",
    data: [],
  };
}

export async function createSubmission(
  input: CreateSubmissionInput,
): Promise<ServicePlaceholderResult<null>> {
  void input;
  return {
    implemented: false,
    message: "Submission upload is not implemented yet; no file or record was saved.",
    data: null,
  };
}

export async function listFeedback(): Promise<ServicePlaceholderResult<FeedbackSummary[]>> {
  return {
    implemented: false,
    message: "Feedback endpoint placeholder: database connection is not configured yet.",
    data: [],
  };
}

export async function createFeedback(
  input: CreateFeedbackInput,
): Promise<ServicePlaceholderResult<null>> {
  void input;
  return {
    implemented: false,
    message: "Feedback creation is not implemented yet; no feedback was saved.",
    data: null,
  };
}

export async function listLecturerSubmissions(
  lecturerId: string,
  filters?: { assignmentId?: string; moduleId?: string; status?: string },
): Promise<LecturerSubmissionRecord[]> {
  const rows = await prisma.submission.findMany({
    where: {
      assignment: {
        lecturerId,
        ...(filters?.moduleId ? { moduleId: filters.moduleId } : {}),
      },
      ...(filters?.assignmentId ? { assignmentId: filters.assignmentId } : {}),
    },
    include: {
      student: { select: { id: true, fullName: true, email: true } },
      assignment: {
        select: {
          id: true,
          title: true,
          dueDate: true,
          maxScore: true,
          module: { select: { id: true, code: true, title: true } },
        },
      },
      feedback: true,
    },
    orderBy: { submittedAt: "desc" },
  });

  const mapped: LecturerSubmissionRecord[] = rows.map((s) => ({
    id: s.id,
    assignmentId: s.assignment.id,
    assignmentTitle: s.assignment.title,
    assignmentDueDate: s.assignment.dueDate.toISOString(),
    maxScore: s.assignment.maxScore,
    moduleId: s.assignment.module.id,
    moduleCode: s.assignment.module.code,
    moduleTitle: s.assignment.module.title,
    studentId: s.student.id,
    studentName: s.student.fullName,
    studentEmail: s.student.email,
    fileName: s.fileName,
    fileSize: s.fileSize,
    mimeType: s.mimeType,
    notes: s.notes,
    status: s.status,
    isLate:
      s.status === "LATE" ||
      s.submittedAt.getTime() > s.assignment.dueDate.getTime(),
    submittedAt: s.submittedAt.toISOString(),
    feedback: s.feedback
      ? {
          id: s.feedback.id,
          submissionId: s.feedback.submissionId,
          score: s.feedback.score,
          comments: s.feedback.comments,
          createdAt: s.feedback.createdAt.toISOString(),
          updatedAt: s.feedback.updatedAt.toISOString(),
        }
      : null,
  }));

  if (filters?.status && filters.status !== "ALL") {
    if (filters.status === "PENDING_REVIEW") {
      return mapped.filter((item) => !item.feedback);
    }
    return mapped.filter((item) => item.status === filters.status);
  }

  return mapped;
}

const SUBMISSION_STORAGE_ROOT = path.resolve(process.cwd(), "storage", "submissions");

export async function getLecturerSubmissionFile(
  lecturerId: string,
  submissionId: string,
): Promise<
  | {
      ok: true;
      fileName: string;
      mimeType: string;
      buffer: Buffer;
    }
  | { ok: false; status: number; message: string }
> {
  const submission = await prisma.submission.findFirst({
    where: {
      id: submissionId,
      assignment: { lecturerId },
    },
    select: {
      fileName: true,
      filePath: true,
      mimeType: true,
    },
  });

  if (!submission) {
    return {
      ok: false,
      status: 404,
      message: "Submission not found or you do not have permission to download it.",
    };
  }

  const resolvedPath = path.resolve(SUBMISSION_STORAGE_ROOT, submission.filePath);
  const relative = path.relative(SUBMISSION_STORAGE_ROOT, resolvedPath);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    return {
      ok: false,
      status: 403,
      message: "Invalid file path.",
    };
  }

  try {
    const buffer = await fs.readFile(resolvedPath);
    return {
      ok: true,
      fileName: path.basename(submission.fileName),
      mimeType: submission.mimeType || "application/octet-stream",
      buffer,
    };
  } catch {
    return {
      ok: false,
      status: 404,
      message: "Submitted file is not available on storage.",
    };
  }
}

export async function saveLecturerFeedback(
  lecturerId: string,
  input: LecturerFeedbackInput,
): Promise<ServiceResult<LecturerFeedbackDetail | null>> {
  const submission = await prisma.submission.findFirst({
    where: {
      id: input.submissionId,
      assignment: { lecturerId },
    },
    include: {
      assignment: { select: { maxScore: true } },
    },
  });

  if (!submission) {
    return {
      success: false,
      status: 404,
      message: "Submission not found or you do not have permission to review it.",
      data: null,
    };
  }

  if (
    input.score !== null &&
    input.score !== undefined &&
    input.score > submission.assignment.maxScore
  ) {
    return {
      success: false,
      status: 400,
      message: `Marks cannot exceed the assignment maximum of ${submission.assignment.maxScore}.`,
      errors: {
        score: [
          `Marks must be between 0 and ${submission.assignment.maxScore}.`,
        ],
      },
      data: null,
    };
  }

  const normalizedScore = input.score ?? null;

  const feedback = await prisma.$transaction(async (tx) => {
    const saved = await tx.feedback.upsert({
      where: { submissionId: submission.id },
      update: {
        score: normalizedScore,
        comments: input.comments.trim(),
        lecturerId,
      },
      create: {
        submissionId: submission.id,
        lecturerId,
        score: normalizedScore,
        comments: input.comments.trim(),
      },
    });

    await tx.submission.update({
      where: { id: submission.id },
      data: { status: "GRADED" },
    });

    return saved;
  });

  return {
    success: true,
    status: 200,
    message: "Feedback saved successfully.",
    data: {
      id: feedback.id,
      submissionId: feedback.submissionId,
      score: feedback.score,
      comments: feedback.comments,
      createdAt: feedback.createdAt.toISOString(),
      updatedAt: feedback.updatedAt.toISOString(),
    },
  };
}
