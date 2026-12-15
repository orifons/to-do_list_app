import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Check, Circle, Ellipsis, Eye, Pencil, Trash2 } from "lucide-react";
import { taskTypeLabels, type Task } from "@/features/task/types";
import TaskSelectionControl from "@/features/task/components/TaskSelectionControl";
import TaskMetadata from "./TaskMetaData";
import TaskStatus from "./TaskStatus";

function TaskListItem({
  task,
  now,
  onViewDetails,
  onEditTask,
  onToggleCompleted,
  onDeleteTask,
  isUpdating,
  selected,
  selectionMode,
  onToggleSelection,
}: {
  task: Task;
  now: number;
  onViewDetails: (taskId: number) => void;
  onEditTask: (task: Task) => void;
  onToggleCompleted: (taskId: number, completed: boolean) => void;
  onDeleteTask: (task: Task) => void;
  isUpdating: boolean;
  selected: boolean;
  selectionMode: boolean;
  onToggleSelection: (taskId: number) => void;
}) {
  return (
    <article className={`group flex flex-col gap-3 border-b border-l-4 px-4 py-5 transition-colors last:border-b-0 hover:bg-muted/30 sm:flex-row sm:items-center sm:gap-5 sm:px-5 ${
      selected
        ? "border-primary/30 border-l-primary bg-primary/10"
        : "border-border/70 border-l-transparent"
    }`}>
      <div className="flex min-w-0 flex-1 items-start gap-3.5">
        <TaskSelectionControl
          task={task}
          selected={selected}
          selectionMode={selectionMode}
          onToggleSelection={onToggleSelection}
        />
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <h2 className={task.completed ? "font-medium text-muted-foreground line-through" : "font-semibold"}>
              {task.title}
            </h2>
            <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
              {taskTypeLabels[task.task_type]}
            </span>
          </div>
          {task.description && (
            <p className="mb-2 line-clamp-1 text-sm text-muted-foreground">
              {task.description}
            </p>
          )}
          <TaskMetadata task={task} />
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3 self-end sm:self-auto">
        <TaskStatus task={task} now={now} />
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label={`Actions for ${task.title}`}
                title="Task actions"
              />
            }
          >
            <Ellipsis aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44 min-w-0">
            <DropdownMenuItem onClick={() => onViewDetails(task.id)}>
              <Eye aria-hidden="true" />
              View details
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onEditTask(task)}>
              <Pencil aria-hidden="true" />
              Edit task
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={isUpdating}
              onClick={() => onToggleCompleted(task.id, !task.completed)}
            >
              {task.completed ? (
                <Circle aria-hidden="true" />
              ) : (
                <Check aria-hidden="true" />
              )}
              {task.completed ? "Mark pending" : "Mark completed"}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => onDeleteTask(task)}
            >
              <Trash2 aria-hidden="true" />
              Delete task
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </article>
  );
}

export default TaskListItem;