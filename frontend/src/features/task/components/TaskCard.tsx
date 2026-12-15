import { Card, CardContent } from "@/components/ui/card";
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

import TaskMetadata from "@/features/task/components/TaskMetaData";
import TaskSelectionControl from "@/features/task/components/TaskSelectionControl";
import TaskStatus from "@/features/task/components/TaskStatus";

function TaskCard({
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
    <Card
      size="sm"
      className={`group h-full rounded-2xl border-0 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${
        selected
          ? "bg-primary/10 ring-2 ring-primary/80 shadow-md shadow-primary/15"
          : "ring-1 ring-border/80"
      }`}
    >
      <CardContent className="flex h-full flex-col px-5 py-0">
        <div className="mb-3 flex items-center justify-between gap-3">
          <TaskSelectionControl
            task={task}
            selected={selected}
            selectionMode={selectionMode}
            onToggleSelection={onToggleSelection}
          />
          <div className="flex shrink-0 items-center gap-2">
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
        </div>
        <div className="mb-5">
          <span className="mb-2 inline-block text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            {taskTypeLabels[task.task_type]}
          </span>
          <h2 className={task.completed ? "mb-2 font-semibold text-muted-foreground line-through" : "mb-2 font-semibold"}>
            {task.title}
          </h2>
          <p className="line-clamp-3 min-h-5 text-sm leading-relaxed text-muted-foreground">
            {task.description || "No description"}
          </p>
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-border/70 pt-3">
          <TaskMetadata task={task} />
        </div>
      </CardContent>
    </Card>
  );
}

export default TaskCard