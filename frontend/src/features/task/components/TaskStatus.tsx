import { AlertCircle, CalendarClock, Check, Circle } from "lucide-react";
import type { Task } from "@/features/task/types";
import { getTaskDisplayStatus } from "@/features/task/utils/task-status";

function TaskStatus({ task, now }: { task: Task; now: number }) {
  const status = getTaskDisplayStatus(task, now);
  const className =
    status === "completed"
      ? "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400"
      : status === "overdue"
        ? "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-rose-500/10 px-2.5 py-1 text-[11px] font-medium text-rose-700 dark:text-rose-400"
        : status === "past"
          ? "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-slate-500/10 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-400"
          : "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-700 dark:text-amber-400";

  return (
    <span className={className}>
      {status === "completed" ? (
        <Check className="size-3" aria-hidden="true" />
      ) : status === "overdue" ? (
        <AlertCircle className="size-3" aria-hidden="true" />
      ) : status === "past" ? (
        <CalendarClock className="size-3" aria-hidden="true" />
      ) : (
        <Circle className="size-2.5" aria-hidden="true" />
      )}
      {status === "completed"
        ? "Completed"
        : status === "overdue"
          ? "Overdue"
          : status === "past"
            ? "Past"
            : "Pending"}
    </span>
  );
}

export default TaskStatus