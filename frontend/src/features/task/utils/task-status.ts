import type { Task } from "@/features/task/types";

export type TaskDisplayStatus = "completed" | "pending" | "overdue" | "past";

export function getTaskDisplayStatus(
  task: Pick<Task, "completed" | "due_date" | "task_type">,
  now: number = Date.now(),
): TaskDisplayStatus {
  if (task.completed) return "completed";
  if (new Date(task.due_date).getTime() >= now) return "pending";
  return task.task_type === "task" ? "overdue" : "past";
}
