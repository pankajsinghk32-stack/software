import { describe, expect, it } from "vitest";
import {
  adminCreateModuleSchema,
  lecturerCreateAssignmentSchema,
  lecturerFeedbackSchema,
  lecturerModuleSchema,
} from "../src/lib/validations/assignment.schema";
import {
  computeAssignmentStatus,
  computeStudentTrackingStatus,
} from "../src/lib/assignment-status";

describe("Lecturer status tracking helpers", () => {
  const now = new Date("2026-12-10T12:00:00Z");
  const futureDue = new Date("2026-12-15T12:00:00Z");
  const pastDue = new Date("2026-12-05T12:00:00Z");

  it("computes assignment status as DRAFT, ACTIVE, or OVERDUE", () => {
    expect(computeAssignmentStatus("DRAFT", pastDue, now)).toBe("DRAFT");
    expect(computeAssignmentStatus("PUBLISHED", futureDue, now)).toBe("ACTIVE");
    expect(computeAssignmentStatus("PUBLISHED", pastDue, now)).toBe("OVERDUE");
  });

  it("computes student tracking statuses automatically", () => {
    expect(
      computeStudentTrackingStatus({
        dueDate: futureDue,
        submission: null,
        now,
      }),
    ).toBe("PENDING");

    expect(
      computeStudentTrackingStatus({
        dueDate: pastDue,
        submission: null,
        now,
      }),
    ).toBe("OVERDUE");

    expect(
      computeStudentTrackingStatus({
        dueDate: futureDue,
        submission: {
          submittedAt: new Date("2026-12-09T10:00:00Z"),
          status: "SUBMITTED",
          hasFeedback: false,
        },
        now,
      }),
    ).toBe("SUBMITTED");

    expect(
      computeStudentTrackingStatus({
        dueDate: pastDue,
        submission: {
          submittedAt: new Date("2026-12-06T10:00:00Z"),
          status: "LATE",
          hasFeedback: false,
        },
        now,
      }),
    ).toBe("SUBMITTED_LATE");

    expect(
      computeStudentTrackingStatus({
        dueDate: pastDue,
        submission: {
          submittedAt: new Date("2026-12-06T10:00:00Z"),
          status: "GRADED",
          hasFeedback: true,
        },
        now,
      }),
    ).toBe("GRADED");
  });
});

describe("Lecturer validation schemas", () => {
  it("validates module creation input", () => {
    const valid = lecturerModuleSchema.safeParse({
      code: "SE-301",
      title: "Software Engineering",
      semester: "2026-S1",
    });
    expect(valid.success).toBe(true);

    const invalid = lecturerModuleSchema.safeParse({
      code: "S",
      title: "SE",
      semester: "",
    });
    expect(invalid.success).toBe(false);
  });

  it("validates assignment creation input", () => {
    const valid = lecturerCreateAssignmentSchema.safeParse({
      moduleId: "mod_123",
      title: "Architecture Report",
      description: "Write a 10-page architecture trade-off evaluation report.",
      dueDate: "2026-12-20T23:59:00Z",
      maxScore: 100,
      publishNow: true,
    });
    expect(valid.success).toBe(true);

    const invalid = lecturerCreateAssignmentSchema.safeParse({
      moduleId: "",
      title: "Hi",
      description: "Short",
      dueDate: "not-a-date",
      maxScore: 0,
    });
    expect(invalid.success).toBe(false);
  });

  it("validates feedback with optional marks", () => {
    const commentsOnly = lecturerFeedbackSchema.safeParse({
      submissionId: "sub_123",
      score: null,
      comments: "Well structured requirements section.",
    });
    expect(commentsOnly.success).toBe(true);

    const withScore = lecturerFeedbackSchema.safeParse({
      submissionId: "sub_123",
      score: 88,
      comments: "Clear diagrams and complete test coverage.",
    });
    expect(withScore.success).toBe(true);
  });

  it("validates admin module creation with assigned lecturer", () => {
    expect(
      adminCreateModuleSchema.safeParse({
        code: "CS-310",
        title: "Distributed Systems",
        semester: "2026-S1",
        lecturerId: "lec_123",
      }).success,
    ).toBe(true);

    expect(
      adminCreateModuleSchema.safeParse({
        code: "CS-310",
        title: "Distributed Systems",
        semester: "2026-S1",
        lecturerId: "",
      }).success,
    ).toBe(false);
  });
});
