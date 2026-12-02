// Shared TypeScript types and interfaces for the Student Academic Assignment and Deadline Management System.
// These types are shared across frontend components, validation schemas, and backend services.

export type UserRole = "STUDENT" | "LECTURER" | "ADMIN";

export type AssignmentStatus = "PENDING" | "SUBMITTED" | "GRADED" | "OVERDUE";

export type SubmissionStatus = "DRAFT" | "SUBMITTED" | "LATE" | "GRADED";

export interface UserSummary {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface AssignmentSummary {
  id: string;
  title: string;
  courseCode: string;
  description: string;
  dueDate: string;
  maxScore: number;
  status: AssignmentStatus;
  lecturerName: string;
}

export interface SubmissionSummary {
  id: string;
  assignmentId: string;
  studentId: string;
  fileName: string;
  submittedAt: string;
  status: SubmissionStatus;
}

export interface FeedbackSummary {
  id: string;
  submissionId: string;
  lecturerName: string;
  score: number | null;
  comments: string;
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  errors?: Record<string, string[]>;
}
