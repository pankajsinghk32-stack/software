// Shared TypeScript types and interfaces for the Student Academic Assignment and Deadline Management System.
// These types are shared across frontend components, validation schemas, and backend services.

export type UserRole = "STUDENT" | "LECTURER" | "ADMIN";

export type AssignmentStatus = "PENDING" | "SUBMITTED" | "GRADED" | "OVERDUE";

export type AssignmentPublishStatus = "DRAFT" | "PUBLISHED";

export type ComputedAssignmentStatus = "DRAFT" | "ACTIVE" | "OVERDUE";

export type SubmissionStatus = "DRAFT" | "SUBMITTED" | "LATE" | "GRADED";

export type StudentTrackingStatus =
  | "SUBMITTED"
  | "SUBMITTED_LATE"
  | "GRADED"
  | "PENDING"
  | "OVERDUE";

export interface UserSummary {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  isActive: boolean;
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

export interface EnrolledStudentSummary {
  id: string;
  fullName: string;
  email: string;
}

export interface LecturerModuleSummary {
  id: string;
  code: string;
  title: string;
  description: string | null;
  semester: string;
  materialFileName: string | null;
  materialFileSize: number | null;
  enrolledCount: number;
  enrolledStudents: EnrolledStudentSummary[];
  assignmentCount: number;
  publishedCount: number;
  createdAt: string;
}

export interface AdminModuleSummary {
  id: string;
  code: string;
  title: string;
  description: string | null;
  semester: string;
  materialFileName: string | null;
  materialFileSize: number | null;
  lecturerId: string;
  lecturerName: string;
  lecturerEmail: string;
  enrolledCount: number;
  assignmentCount: number;
  createdAt: string;
}

export interface LecturerAssignmentDetail {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  maxScore: number;
  publishStatus: AssignmentPublishStatus;
  computedStatus: ComputedAssignmentStatus;
  publishedAt: string | null;
  materialFileName: string | null;
  materialFileSize: number | null;
  moduleId: string;
  moduleCode: string;
  moduleTitle: string;
  enrolledCount: number;
  submissionCount: number;
  lateSubmissionCount: number;
  gradedCount: number;
  pendingReviewCount: number;
  pendingStudentCount: number;
  overdueStudentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface LecturerFeedbackDetail {
  id: string;
  submissionId: string;
  score: number | null;
  comments: string;
  createdAt: string;
  updatedAt: string;
}

export interface LecturerSubmissionRecord {
  id: string;
  assignmentId: string;
  assignmentTitle: string;
  assignmentDueDate: string;
  maxScore: number;
  moduleId: string;
  moduleCode: string;
  moduleTitle: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  notes: string | null;
  status: "SUBMITTED" | "LATE" | "GRADED";
  isLate: boolean;
  submittedAt: string;
  feedback: LecturerFeedbackDetail | null;
}

export interface AssignmentStudentTrackingRow {
  studentId: string;
  studentName: string;
  studentEmail: string;
  trackingStatus: StudentTrackingStatus;
  submissionId: string | null;
  fileName: string | null;
  submittedAt: string | null;
  score: number | null;
  hasFeedback: boolean;
}

export interface LecturerDashboardData {
  stats: {
    assignedModules: number;
    totalAssignments: number;
    publishedAssignments: number;
    draftAssignments: number;
    totalSubmissions: number;
    pendingReviews: number;
    pendingStudentWork: number;
    overdueAssignments: number;
    overdueStudentWork: number;
  };
  modules: LecturerModuleSummary[];
  assignments: LecturerAssignmentDetail[];
  recentSubmissions: LecturerSubmissionRecord[];
}

export interface StudentSubmissionDetail {
  id: string;
  assignmentId: string;
  assignmentTitle: string;
  assignmentDueDate: string;
  maxScore: number;
  moduleCode: string;
  moduleTitle: string;
  lecturerName: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  notes: string | null;
  status: "SUBMITTED" | "LATE" | "GRADED";
  isLate: boolean;
  submittedAt: string;
  feedback: LecturerFeedbackDetail | null;
}

export interface StudentModuleSummary {
  id: string;
  code: string;
  title: string;
  description: string | null;
  semester: string;
  lecturerName: string;
  lecturerEmail: string;
  materialFileName: string | null;
  materialFileSize: number | null;
  publishedAssignmentCount: number;
  enrolledAt: string;
}

export interface StudentAssignmentDetail {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  maxScore: number;
  publishedAt: string | null;
  materialFileName: string | null;
  materialFileSize: number | null;
  moduleId: string;
  moduleCode: string;
  moduleTitle: string;
  moduleMaterialFileName: string | null;
  lecturerName: string;
  trackingStatus: StudentTrackingStatus;
  submission: StudentSubmissionDetail | null;
}

export interface StudentDashboardData {
  stats: {
    enrolledModules: number;
    totalAssignments: number;
    pendingAssignments: number;
    submittedAssignments: number;
    gradedAssignments: number;
    upcomingDeadlines: number;
    overdueWork: number;
  };
  modules: StudentModuleSummary[];
  assignments: StudentAssignmentDetail[];
  submissions: StudentSubmissionDetail[];
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  errors?: Record<string, string[]>;
}
