import { z } from "zod";

/**
 * Validation schemas for assignments, submissions, and lecturer feedback.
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
  dueDate: z
    .string()
    .min(1, "Due date is required."),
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

export type CreateAssignmentInput = z.infer<typeof createAssignmentSchema>;
export type CreateSubmissionInput = z.infer<typeof createSubmissionSchema>;
export type CreateFeedbackInput = z.infer<typeof createFeedbackSchema>;
