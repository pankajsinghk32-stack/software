import { z } from "zod";

/**
 * Validation schemas for assignments, submissions, modules, and lecturer feedback.
 * Shared between client forms and server Route Handlers.
 */

export const createAssignmentSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Assignment title must be at least 3 characters.")
    .max(150, "Assignment title cannot exceed 150 characters."),
  courseCode: z
    .string()
    .trim()
    .min(2, "Course code is required.")
    .max(20, "Course code cannot exceed 20 characters."),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters.")
    .max(5000, "Description is too long."),
  dueDate: z.string().min(1, "Due date is required."),
  maxScore: z
    .number()
    .int("Maximum score must be a whole number.")
    .min(1, "Maximum score must be at least 1.")
    .max(1000, "Maximum score cannot exceed 1000."),
});

export const createSubmissionSchema = z.object({
  assignmentId: z.string().trim().min(1, "Assignment ID is required."),
  fileName: z.string().trim().min(1, "File name is required."),
  notes: z.string().trim().max(1000, "Notes cannot exceed 1000 characters.").optional(),
});

export const createFeedbackSchema = z.object({
  submissionId: z.string().trim().min(1, "Submission ID is required."),
  score: z.number().min(0, "Score cannot be negative.").max(1000).nullable().optional(),
  comments: z
    .string()
    .trim()
    .min(3, "Feedback comments must be at least 3 characters.")
    .max(2000, "Feedback comments cannot exceed 2000 characters."),
});

const validDueDateString = z
  .string()
  .trim()
  .min(1, "Deadline date and time is required.")
  .refine((val) => !Number.isNaN(new Date(val).getTime()), {
    message: "Please provide a valid deadline date and time.",
  });

export const lecturerModuleSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Module code must be at least 2 characters.")
    .max(20, "Module code cannot exceed 20 characters."),
  title: z
    .string()
    .trim()
    .min(3, "Module title must be at least 3 characters.")
    .max(120, "Module title cannot exceed 120 characters."),
  description: z
    .string()
    .trim()
    .max(1000, "Description cannot exceed 1000 characters.")
    .optional(),
  semester: z
    .string()
    .trim()
    .min(2, "Semester is required.")
    .max(30, "Semester cannot exceed 30 characters."),
});

export const adminCreateModuleSchema = lecturerModuleSchema.extend({
  lecturerId: z.string().trim().min(1, "Please select a lecturer to assign."),
});

export const adminReassignModuleSchema = z.object({
  lecturerId: z.string().trim().min(1, "Please select a lecturer."),
});

export const enrollStudentSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Student email is required.")
    .email("Please enter a valid student email address."),
});

export const lecturerCreateAssignmentSchema = z.object({
  moduleId: z.string().trim().min(1, "Please select an assigned module."),
  title: z
    .string()
    .trim()
    .min(3, "Assignment title must be at least 3 characters.")
    .max(150, "Assignment title cannot exceed 150 characters."),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters.")
    .max(5000, "Description cannot exceed 5000 characters."),
  dueDate: validDueDateString,
  maxScore: z
    .number({ message: "Maximum score must be a number." })
    .int("Maximum score must be a whole number.")
    .min(1, "Maximum score must be at least 1.")
    .max(1000, "Maximum score cannot exceed 1000."),
  publishNow: z.boolean().optional().default(false),
});

export const lecturerUpdateAssignmentSchema = z.object({
  moduleId: z.string().trim().min(1, "Please select an assigned module."),
  title: z
    .string()
    .trim()
    .min(3, "Assignment title must be at least 3 characters.")
    .max(150, "Assignment title cannot exceed 150 characters."),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters.")
    .max(5000, "Description cannot exceed 5000 characters."),
  dueDate: validDueDateString,
  maxScore: z
    .number({ message: "Maximum score must be a number." })
    .int("Maximum score must be a whole number.")
    .min(1, "Maximum score must be at least 1.")
    .max(1000, "Maximum score cannot exceed 1000."),
  status: z.enum(["DRAFT", "PUBLISHED"]).optional(),
});

export const lecturerPublishAssignmentSchema = z.object({
  publish: z.boolean({ message: "Publish flag must be a boolean." }),
});

export const lecturerFeedbackSchema = z.object({
  submissionId: z.string().trim().min(1, "Submission ID is required."),
  score: z
    .number({ message: "Marks must be a whole number." })
    .int("Marks must be a whole number.")
    .min(0, "Marks cannot be negative.")
    .max(1000, "Marks cannot exceed 1000.")
    .nullable()
    .optional(),
  comments: z
    .string()
    .trim()
    .min(3, "Written feedback must be at least 3 characters.")
    .max(2000, "Written feedback cannot exceed 2000 characters."),
});

export {
  ALLOWED_SUBMISSION_EXTENSIONS,
  MAX_SUBMISSION_FILE_BYTES,
} from "../upload-validation";

export const studentSubmissionNotesSchema = z.object({
  assignmentId: z.string().trim().min(1, "Assignment ID is required."),
  notes: z
    .string()
    .trim()
    .max(1000, "Submission notes cannot exceed 1000 characters.")
    .optional(),
});

export const lecturerProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(100, "Full name cannot exceed 100 characters."),
});

export type CreateAssignmentInput = z.infer<typeof createAssignmentSchema>;
export type CreateSubmissionInput = z.infer<typeof createSubmissionSchema>;
export type CreateFeedbackInput = z.infer<typeof createFeedbackSchema>;
export type LecturerModuleInput = z.infer<typeof lecturerModuleSchema>;
export type AdminCreateModuleInput = z.infer<typeof adminCreateModuleSchema>;
export type AdminReassignModuleInput = z.infer<typeof adminReassignModuleSchema>;
export type EnrollStudentInput = z.infer<typeof enrollStudentSchema>;
export type LecturerCreateAssignmentInput = z.infer<typeof lecturerCreateAssignmentSchema>;
export type LecturerUpdateAssignmentInput = z.infer<typeof lecturerUpdateAssignmentSchema>;
export type LecturerFeedbackInput = z.infer<typeof lecturerFeedbackSchema>;
export type LecturerProfileInput = z.infer<typeof lecturerProfileSchema>;
