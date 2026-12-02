// src/components/tasks/KanbanBoard.tsx
"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { Plus, CheckSquare } from "lucide-react";
import { Task, TaskStatus } from "@/lib/types/database";
import { useTaskStore } from "@/stores/taskStore";
import { useAuthStore } from "@/stores/authStore";
import { TaskCard } from "./TaskCard";
import { TaskDetailDrawer } from "./TaskDetailDrawer";
import { CreateTaskModal } from "./CreateTaskModal";
import { Skeleton } from "@/components/common/Skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { Tooltip } from "@/components/common/Tooltip";

const COLUMNS: { id: TaskStatus; title: string; color: string }[] = [
  { id: "todo", title: "To Do", color: "border-border" },
  { id: "in_progress", title: "In Progress", color: "border-brand-teal/40" },
  { id: "review", title: "Review", color: "border-brand-amber/40" },
  { id: "done", title: "Done", color: "border-brand-violet/40" },
];

export function KanbanBoard() {
  const { tasks, isLoading, reorderWithinColumn, moveToDifferentColumn } =
    useTaskStore();
  const { membership } = useAuthStore();

  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [createModalStatus, setCreateModalStatus] = useState<TaskStatus | null>(
    null
  );

  // Drag tracking state
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [draggedFromStatus, setDraggedFromStatus] = useState<TaskStatus | null>(
    null
  );
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);

  const canEdit =
    membership?.role === "admin" || membership?.role === "member";

  // Drag Start Handler
  const handleDragStart = (e: React.DragEvent, task: Task) => {
    if (!canEdit) return;
    setDraggedTaskId(task.id);
    setDraggedFromStatus(task.status);
    e.dataTransfer.setData("text/plain", task.id);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragEnd = () => {
    setDraggedTaskId(null);
    setDraggedFromStatus(null);
    setDragOverColumn(null);
  };

  // EXPLICIT OPERATION 1: Reorder within same column
  const handleReorderWithinColumn = async (
    columnStatus: TaskStatus,
    targetTaskId: string
  ) => {
    if (!draggedTaskId || draggedFromStatus !== columnStatus) return;
    if (draggedTaskId === targetTaskId) return;

    const columnTasks = tasks
      .filter((t) => t.status === columnStatus)
      .sort((a, b) => a.position - b.position);

    const fromIndex = columnTasks.findIndex((t) => t.id === draggedTaskId);
    const toIndex = columnTasks.findIndex((t) => t.id === targetTaskId);

    if (fromIndex === -1 || toIndex === -1) return;

    const reordered = [...columnTasks];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);

    const orderedIds = reordered.map((t) => t.id);

    const res = await reorderWithinColumn(columnStatus, orderedIds);
    if (!res.success) {
      toast.error(res.error || "Failed to reorder tasks");
    }
  };

  // EXPLICIT OPERATION 2: Move to a different column
  const handleMoveToDifferentColumn = async (
    targetStatus: TaskStatus,
    targetPosition?: number
  ) => {
    if (!draggedTaskId || !draggedFromStatus) return;
    if (draggedFromStatus === targetStatus) {
      return;
    }

    const columnTasks = tasks
      .filter((t) => t.status === targetStatus)
      .sort((a, b) => a.position - b.position);

    const newPosition =
      targetPosition !== undefined ? targetPosition : columnTasks.length;

    const targetColLabel =
      COLUMNS.find((c) => c.id === targetStatus)?.title || targetStatus;

    const taskIdToMove = draggedTaskId;
    setDraggedTaskId(null);
    setDraggedFromStatus(null);
    setDragOverColumn(null);

    const res = await moveToDifferentColumn(
      taskIdToMove,
      targetStatus,
      newPosition
    );
    if (!res.success) {
      toast.error(res.error || "Failed to move task");
    } else {
      toast.success(`Moved task to ${targetColLabel}`);
    }
  };

  const handleDragOverColumn = (e: React.DragEvent, status: TaskStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverColumn !== status) {
      setDragOverColumn(status);
    }
  };

  const handleDropOnColumn = (e: React.DragEvent, status: TaskStatus) => {
    e.preventDefault();
    if (!draggedTaskId || !draggedFromStatus) return;

    if (draggedFromStatus !== status) {
      handleMoveToDifferentColumn(status);
    } else {
      handleDragEnd();
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* 4 Kanban Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 flex-1 items-start">
        {COLUMNS.map((column) => {
          const columnTasks = tasks
            .filter((t) => t.status === column.id)
            .sort((a, b) => a.position - b.position);

          const isTargetingThisCol =
            dragOverColumn === column.id && draggedFromStatus !== column.id;

          return (
            <div
              key={column.id}
              onDragOver={(e) => handleDragOverColumn(e, column.id)}
              onDrop={(e) => handleDropOnColumn(e, column.id)}
              className={`bg-surface border rounded-lg p-3 flex flex-col min-h-[480px] motion-fast ${
                isTargetingThisCol
                  ? "border-dashed border-brand-teal ring-1 ring-brand-teal/60 bg-brand-teal-surface/10"
                  : column.color
              }`}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-border/60">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-semibold text-foreground uppercase tracking-wider">
                    {column.title}
                  </h3>
                  <span className="text-[10px] bg-surface-elevated text-muted-foreground/80 font-mono px-1.5 py-0.5 rounded">
                    {columnTasks.length}
                  </span>
                </div>

                {canEdit && (
                  <Tooltip label={`Add task to ${column.title}`}>
                    <button
                      type="button"
                      onClick={() => setCreateModalStatus(column.id)}
                      aria-label={`Add task to ${column.title}`}
                      className="min-w-[32px] min-h-[32px] flex items-center justify-center hover:bg-surface-elevated rounded text-muted-foreground hover:text-foreground motion-fast focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-teal"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </Tooltip>
                )}
              </div>

              {/* Tasks List / Skeleton / Empty State */}
              <div className="flex-1 space-y-2.5 overflow-y-auto">
                {isLoading && tasks.length === 0 ? (
                  <>
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-24 w-full" />
                  </>
                ) : columnTasks.length === 0 ? (
                  <EmptyState
                    compact
                    icon={CheckSquare}
                    title={`No ${column.title} tasks`}
                    description="Tasks in this stage will appear here."
                    actionLabel={canEdit ? "Add task" : undefined}
                    onAction={
                      canEdit
                        ? () => setCreateModalStatus(column.id)
                        : undefined
                    }
                    className="border-dashed bg-surface-subtle/50"
                  />
                ) : (
                  columnTasks.map((task) => (
                    <div
                      key={task.id}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (draggedFromStatus === column.id) {
                          handleReorderWithinColumn(column.id, task.id);
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (
                          draggedFromStatus &&
                          draggedFromStatus !== column.id
                        ) {
                          const pos = columnTasks.findIndex(
                            (t) => t.id === task.id
                          );
                          handleMoveToDifferentColumn(
                            column.id,
                            pos >= 0 ? pos : 0
                          );
                        } else {
                          handleDragEnd();
                        }
                      }}
                    >
                      <TaskCard
                        task={task}
                        isDragging={draggedTaskId === task.id}
                        onSelect={(t) => setSelectedTask(t)}
                        onDragStart={handleDragStart}
                        onDragEnd={handleDragEnd}
                        onDragOver={(e) => e.preventDefault()}
                      />
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Task Detail Slide-over Panel */}
      <TaskDetailDrawer
        task={selectedTask}
        onClose={() => setSelectedTask(null)}
      />

      {/* Create Task Modal */}
      {createModalStatus && (
        <CreateTaskModal
          isOpen={true}
          defaultStatus={createModalStatus}
          onClose={() => setCreateModalStatus(null)}
        />
      )}
    </div>
  );
}
