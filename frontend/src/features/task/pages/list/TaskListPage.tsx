import axiosInstance from "@/configs/axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { API_URLS } from "@/configs/api-urls";
import {
  CalendarDays,
  Check,
  Circle,
  Clock3,
  LayoutGrid,
  List,
  Plus,
  Search,
  Trash2,
} from "lucide-react";

import {
  BulkDeleteTasksDialog,
  DeleteTaskDialog,
  TaskFormDialog,
  TaskDetailDialog,
  TaskCard,
  TaskListItem,
} from "@/features/task/components";
import type {
  Task,
  TaskFilter,
  TaskResponse,
  ViewMode,
} from "@/features/task/types";
import { getTaskDisplayStatus } from "@/features/task/utils/task-status";
import { getApiError } from "@/lib/api-error";

const EMPTY_TASKS: Task[] = [];

function getTasks(response: TaskResponse) {
  return Array.isArray(response) ? response : response.results;
}

function TaskListPage() {
  const view = localStorage.getItem("tasks-mode-view") as ViewMode ?? "cards"

  const [viewMode, setViewMode] = useState<ViewMode>(view);
  const [filter, setFilter] = useState<TaskFilter>("all");
  const [now, setNow] = useState(() => Date.now());
  const [search, setSearch] = useState("");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [taskToEdit, setTaskToEdit] = useState<Task | null>(null);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<number>>(
    () => new Set(),
  );
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    localStorage.setItem("tasks-mode-view", viewMode)
  }, [viewMode])

  useEffect(() => {
    const refreshNow = () => setNow(Date.now());
    const intervalId = window.setInterval(refreshNow, 60_000);
    window.addEventListener("focus", refreshNow);
    document.addEventListener("visibilitychange", refreshNow);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refreshNow);
      document.removeEventListener("visibilitychange", refreshNow);
    };
  }, []);

  const tasksQuery = useQuery({
    queryKey: ["tasks"],
    queryFn: async () => {
      const { data } = await axiosInstance.get<TaskResponse>("/tasks/");
      return getTasks(data);
    },
  });
  const taskError = tasksQuery.isError ? getApiError(tasksQuery.error) : null;

  const tasks = tasksQuery.data ?? EMPTY_TASKS;
  const taskIds = useMemo(
    () => new Set(tasks.map((task) => task.id)),
    [tasks],
  );
  const activeSelectedTaskIds = useMemo(
    () => new Set([...selectedTaskIds].filter((taskId) => taskIds.has(taskId))),
    [selectedTaskIds, taskIds],
  );
  const selectedTasks = tasks.filter((task) =>
    activeSelectedTaskIds.has(task.id),
  );
  const selectionMode = selectedTasks.length > 0;

  const updateSelectedTasksMutation = useMutation({
    mutationFn: async ({
      taskIds,
      completed,
    }: {
      taskIds: number[];
      completed: boolean;
    }) =>
      Promise.allSettled(
        taskIds.map((taskId) =>
          axiosInstance.patch<Task>(API_URLS.tasks.updateTask(taskId), {
            completed,
          }),
        ),
      ),
    onSuccess: async (results, variables) => {
      const updatedTasks = results.flatMap((result) =>
        result.status === "fulfilled" ? [result.value.data] : [],
      );
      const failedResults = results.filter(
        (result) => result.status === "rejected",
      );
      const updatedById = new Map(
        updatedTasks.map((task) => [task.id, task]),
      );

      queryClient.setQueryData<Task[]>(["tasks"], (currentTasks) =>
        currentTasks?.map((task) => updatedById.get(task.id) ?? task),
      );
      updatedTasks.forEach((task) => {
        queryClient.setQueryData(["tasks", task.id], task);
      });

      if (updatedTasks.length > 0) {
        toast.success(
          `${updatedTasks.length} ${
            updatedTasks.length === 1 ? "task" : "tasks"
          } marked as ${variables.completed ? "completed" : "pending"}.`,
        );
      }
      if (failedResults.length > 0) {
        const { message } = getApiError(failedResults[0].reason);
        toast.error(
          `${failedResults.length} ${
            failedResults.length === 1 ? "task could" : "tasks could"
          } not be updated. ${message}`,
        );
      }

      await queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
    onError: (error) => {
      const { message } = getApiError(error);
      toast.error(message || "Unable to update the selected tasks.");
    },
  });
  const filteredTasks = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("en");
    return tasks.filter((task) => {
      const status = getTaskDisplayStatus(task, now);
      const matchesFilter =
        filter === "all" ||
        (filter === "completed" && status === "completed") ||
        (filter === "pending" && status !== "completed") ||
        (filter === "overdue" && (status === "overdue" || status === "past"));
      const matchesSearch =
        !normalizedSearch ||
        `${task.title} ${task.description ?? ""}`
          .toLocaleLowerCase("en")
          .includes(normalizedSearch);
      return matchesFilter && matchesSearch;
    });
  }, [filter, now, search, tasks]);

  const pendingCount = tasks.filter((task) => !task.completed).length;
  const completedCount = tasks.length - pendingCount;
  const overdueCount = tasks.filter((task) => {
    const status = getTaskDisplayStatus(task, now);
    return status === "overdue" || status === "past";
  }).length;
  const filters: { id: TaskFilter; label: string; count: number }[] = [
    { id: "all", label: "All", count: tasks.length },
    { id: "pending", label: "Pending", count: pendingCount },
    { id: "completed", label: "Completed", count: completedCount },
    { id: "overdue", label: "Overdue / past", count: overdueCount },
  ];

  return (
    <>
      <section aria-labelledby="tasks-heading">
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-xs font-semibold tracking-[0.2em] text-primary uppercase">
              Organize your day
            </p>
            <h1 id="tasks-heading" className="text-3xl font-semibold tracking-tight sm:text-4xl">
              My tasks<span className="text-primary">.</span>
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Everything you need to do, all in one place.
            </p>
          </div>
          <Button
            type="button"
            onClick={() => setIsCreateDialogOpen(true)}
            className="w-full rounded-xl normal-case tracking-normal sm:w-auto"
          >
            <Plus aria-hidden="true" />
            New task
          </Button>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/70">
            <CardContent className="flex items-center gap-3.5 p-4">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary/5 text-primary">
                <CalendarDays className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs text-muted-foreground">Total tasks</p>
                <p className="text-xl font-semibold">{tasks.length}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/70">
            <CardContent className="flex items-center gap-3.5 p-4">
              <span className="flex size-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-400">
                <Clock3 className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs text-muted-foreground">To complete</p>
                <p className="text-xl font-semibold">{pendingCount}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/70">
            <CardContent className="flex items-center gap-3.5 p-4">
              <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <Check className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs text-muted-foreground">Completed</p>
                <p className="text-xl font-semibold">{completedCount}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mb-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1" aria-label="Filter tasks">
              {filters.map((item) => (
                <Button
                  key={item.id}
                  type="button"
                  variant={filter === item.id ? "default" : "outline"}
                  size="lg"
                  aria-pressed={filter === item.id}
                  onClick={() => setFilter(item.id)}
                  className={
                    filter === item.id
                      ? "rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground"
                      : "rounded-xl px-3.5 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  }
                >
                  {item.label}
                  <span className={filter === item.id ? "rounded-full bg-primary-foreground/15 px-1.5 py-0.5 text-[10px]" : "rounded-full bg-muted px-1.5 py-0.5 text-[10px]"}>
                    {item.count}
                  </span>
                </Button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-xl border border-border/80 bg-background px-3 text-muted-foreground focus-within:ring-2 focus-within:ring-ring/30 sm:w-56 sm:flex-none">
              <Search className="size-4 shrink-0" aria-hidden="true" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search tasks..."
                aria-label="Search tasks"
                className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
              />
            </label>
            <div className="flex shrink-0 rounded-xl border border-border/80 bg-background p-1" aria-label="View mode">
              <Button
                type="button"
                size="icon-sm"
                variant={viewMode === "list" ? "secondary" : "ghost"}
                aria-label="View as list"
                aria-pressed={viewMode === "list"}
                onClick={() => setViewMode("list")}
                className="rounded-lg"
              >
                <List aria-hidden="true" />
              </Button>
              <Button
                type="button"
                size="icon-sm"
                variant={viewMode === "cards" ? "secondary" : "ghost"}
                aria-label="View as cards"
                aria-pressed={viewMode === "cards"}
                onClick={() => setViewMode("cards")}
                className="rounded-lg"
              >
                <LayoutGrid aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>

        {selectionMode && (
          <div
            className="mb-5 flex flex-col gap-3 rounded-2xl border border-primary/15 bg-background px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between"
            role="toolbar"
            aria-label="Selected task actions"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium" aria-live="polite">
                {selectedTasks.length}{" "}
                {selectedTasks.length === 1 ? "task selected" : "tasks selected"}
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSelectedTaskIds(new Set())}
                className="rounded-lg text-muted-foreground"
              >
                Clear selection
              </Button>
            </div>
            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label="Mark selected tasks as completed"
                disabled={
                  selectedTasks.every((task) => task.completed) ||
                  updateSelectedTasksMutation.isPending
                }
                onClick={() =>
                  updateSelectedTasksMutation.mutate({
                    taskIds: selectedTasks.map((task) => task.id),
                    completed: true,
                  })
                }
                className="rounded-xl"
              >
                <Check aria-hidden="true" />
                Complete
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label="Mark selected tasks as pending"
                disabled={
                  selectedTasks.every((task) => !task.completed) ||
                  updateSelectedTasksMutation.isPending
                }
                onClick={() =>
                  updateSelectedTasksMutation.mutate({
                    taskIds: selectedTasks.map((task) => task.id),
                    completed: false,
                  })
                }
                className="rounded-xl"
              >
                <Circle aria-hidden="true" />
                Set pending
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="icon"
                aria-label={`Delete ${selectedTasks.length} selected ${
                  selectedTasks.length === 1 ? "task" : "tasks"
                }`}
                title="Delete selected tasks"
                disabled={updateSelectedTasksMutation.isPending}
                onClick={() => setIsBulkDeleteOpen(true)}
                className="rounded-xl"
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}

        {tasksQuery.isPending ? (
          <div className="rounded-2xl border border-dashed border-border bg-background px-6 py-16 text-center">
            <div className="mx-auto mb-4 size-7 animate-spin rounded-full border-2 border-primary/20 border-t-primary" role="status" aria-label="Loading tasks" />
            <p className="text-sm text-muted-foreground">Loading your tasks...</p>
          </div>
        ) : tasksQuery.isError ? (
          <div className="rounded-2xl border border-destructive/20 bg-background px-6 py-12 text-center">
            <p className="font-medium">We couldn't load your tasks</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {taskError?.message || "Check your connection and try again."}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void tasksQuery.refetch()}
              className="mt-5 rounded-xl normal-case tracking-normal"
            >
              Try again
            </Button>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-background px-6 py-16 text-center">
            <span className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-primary/5 text-primary">
              <CalendarDays className="size-5" aria-hidden="true" />
            </span>
            <h2 className="font-semibold">
              {tasks.length === 0 ? "You don't have any tasks yet" : "No tasks found"}
            </h2>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
              {tasks.length === 0
                ? "Create your first task and start organizing your day."
                : "Try a different search or change the selected filter."}
            </p>
            {tasks.length === 0 && (
              <Button
                type="button"
                onClick={() => setIsCreateDialogOpen(true)}
                className="mt-5 rounded-xl normal-case tracking-normal"
              >
                <Plus aria-hidden="true" />
                Create your first task
              </Button>
            )}
          </div>
        ) : viewMode === "list" ? (
          <div className="overflow-hidden rounded-2xl border border-border/80 bg-background shadow-sm">
            {filteredTasks.map((task) => (
              <TaskListItem
                key={task.id}
                task={task}
                now={now}
                onViewDetails={setSelectedTaskId}
                onEditTask={setTaskToEdit}
                onToggleCompleted={(taskId, completed) =>
                  updateSelectedTasksMutation.mutate({
                    taskIds: [taskId],
                    completed,
                  })
                }
                onDeleteTask={setTaskToDelete}
                isUpdating={updateSelectedTasksMutation.isPending}
                selected={activeSelectedTaskIds.has(task.id)}
                selectionMode={selectionMode}
                onToggleSelection={(taskId) => {
                  setSelectedTaskIds((current) => {
                    const next = new Set(current);
                    if (next.has(taskId)) next.delete(taskId);
                    else next.add(taskId);
                    return next;
                  });
                }}
              />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                now={now}
                onViewDetails={setSelectedTaskId}
                onEditTask={setTaskToEdit}
                onToggleCompleted={(taskId, completed) =>
                  updateSelectedTasksMutation.mutate({
                    taskIds: [taskId],
                    completed,
                  })
                }
                onDeleteTask={setTaskToDelete}
                isUpdating={updateSelectedTasksMutation.isPending}
                selected={activeSelectedTaskIds.has(task.id)}
                selectionMode={selectionMode}
                onToggleSelection={(taskId) => {
                  setSelectedTaskIds((current) => {
                    const next = new Set(current);
                    if (next.has(taskId)) next.delete(taskId);
                    else next.add(taskId);
                    return next;
                  });
                }}
              />
            ))}
          </div>
        )}

        {!tasksQuery.isPending && !tasksQuery.isError && filteredTasks.length > 0 && (
          <p className="mt-4 text-right text-xs text-muted-foreground">
            Showing {filteredTasks.length} of {tasks.length} tasks
          </p>
        )}
      </section>
      <TaskFormDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        task={null}
      />
      <BulkDeleteTasksDialog
        tasks={selectedTasks}
        open={isBulkDeleteOpen}
        onOpenChange={setIsBulkDeleteOpen}
        onDeleted={(taskIds) => {
          setSelectedTaskIds((current) => {
            const next = new Set(current);
            taskIds.forEach((taskId) => next.delete(taskId));
            return next;
          });
        }}
        onRemoveTask={(taskId) => {
          if (activeSelectedTaskIds.size === 1) setIsBulkDeleteOpen(false);
          setSelectedTaskIds((current) => {
            const next = new Set(current);
            next.delete(taskId);
            return next;
          });
        }}
      />
      {taskToDelete && (
        <DeleteTaskDialog
          task={taskToDelete}
          open
          onOpenChange={(open) => {
            if (!open) setTaskToDelete(null);
          }}
          onDeleted={() => setTaskToDelete(null)}
        />
      )}
      <TaskDetailDialog
        taskId={selectedTaskId}
        now={now}
        onEditTask={(task) => {
          setSelectedTaskId(null);
          setTaskToEdit(task);
        }}
        onOpenChange={(open) => {
          if (!open) setSelectedTaskId(null);
        }}
      />
      <TaskFormDialog
        open={taskToEdit !== null}
        onOpenChange={(open) => {
          if (!open) setTaskToEdit(null);
        }}
        task={taskToEdit}
      />
    </>
  );
}

export default TaskListPage;