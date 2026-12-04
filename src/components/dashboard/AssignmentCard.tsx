import { format } from "date-fns";
import { Calendar, User } from "lucide-react";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/Card";
import type { AssignmentStatus, AssignmentSummary } from "@/types";

export interface AssignmentCardProps {
  assignment: AssignmentSummary;
}

const statusConfig: Record<
  AssignmentStatus,
  { label: string; variant: BadgeVariant }
> = {
  PENDING: { label: "Pending", variant: "warning" },
  SUBMITTED: { label: "Submitted", variant: "info" },
  GRADED: { label: "Graded", variant: "success" },
  OVERDUE: { label: "Overdue", variant: "danger" },
};

export function AssignmentCard({ assignment }: AssignmentCardProps) {
  const status = statusConfig[assignment.status];
  const parsedDate = new Date(assignment.dueDate);
  const formattedDueDate = Number.isNaN(parsedDate.getTime())
    ? assignment.dueDate
    : format(parsedDate, "MMM d, yyyy 'at' h:mm a");

  return (
    <Card className="flex flex-col justify-between transition-shadow hover:shadow-md">
      <div>
        <CardHeader className="flex items-start justify-between gap-3">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
              {assignment.courseCode}
            </span>
            <h3 className="mt-1 text-base font-semibold text-slate-900">
              {assignment.title}
            </h3>
          </div>
          <Badge variant={status.variant}>{status.label}</Badge>
        </CardHeader>

        <CardContent>
          <p className="line-clamp-3 text-sm text-slate-600">
            {assignment.description}
          </p>
        </CardContent>
      </div>

      <CardFooter className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          Due {formattedDueDate}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <User className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          {assignment.lecturerName} · {assignment.maxScore} pts
        </span>
      </CardFooter>
    </Card>
  );
}
