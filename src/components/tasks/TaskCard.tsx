// src/components/tasks/TaskCard.tsx
"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Calendar, Play, GripVertical } from "lucide-react";
import { Task } from "@/lib/types/database";
import { Avatar } from "@/components/common/Avatar";
import { Badge } from "@/components/common/Badge";
import { Tooltip } from "@/components/common/Tooltip";
import { formatDate } from "@/lib/utils";
import { useAnalyticsStore } from "@/stores/analyticsStore";

interface TaskCardProps {
  task: Task;
  isDragging?: boolean;
  onSelect: (task: Task) => void;
  onDragStart: (e: React.DragEvent, task: Task) => void;
  onDragEnd?: (e: React.DragEvent) => void;
  onDragOver: (e: React.DragEvent, task: Task) => void;
}

export function TaskCard({
  task,
  isDragging = false,
  onSelect,
  onDragStart,
  onDragEnd,
  onDragOver,
}: TaskCardProps) {
  const { startTimer } = useAnalyticsStore();
  const prefersReducedMotion = useReducedMotion();

  const isOverdue =
    task.deadline &&
    new Date(task.deadline).getTime() < Date.now() &&
    task.status !== "done";

  return (
    <motion.div
      layout={!prefersReducedMotion}
      transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: "easeOut" }}
      draggable
      onDragStart={(e) => onDragStart(e as unknown as React.DragEvent, task)}
      onDragEnd={(e) => onDragEnd?.(e as unknown as React.DragEvent)}
      onDragOver={(e) => onDragOver(e as unknown as React.DragEvent, task)}
      onClick={() => onSelect(task)}
      className={`bg-surface-elevated hover:bg-surface-hover border border-border rounded p-3 cursor-grab active:cursor-grabbing motion-fast select-none group relative ${
        isDragging ? "opacity-50 scale-[0.98] border-brand-teal/60" : "opacity-100"
      }`}
    >
      {/* Project badge & drag handle */}
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 min-w-0">
          <Tooltip label="Drag to reorder or move">
            <span
              tabIndex={0}
              aria-label="Drag handle"
              className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 text-muted-foreground hover:text-foreground min-w-[20px] min-h-[24px] flex items-center justify-center rounded motion-fast focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-teal"
              onClick={(e) => e.stopPropagation()}
            >
              <GripVertical className="w-3 h-3" />
            </span>
          </Tooltip>
          {task.project && (
            <span className="text-[10px] font-medium text-muted-foreground/80 truncate uppercase tracking-wider">
              {task.project.name}
            </span>
          )}
        </div>

        {task.actual_hours > 0 && (
          <span className="text-[10px] font-mono text-muted-foreground/80 shrink-0">
            {task.actual_hours}h
          </span>
        )}
      </div>

      {/* Task title (visually dominant) */}
      <h4 className="text-[13px] font-medium text-foreground mb-2.5 leading-snug">
        {task.title}
      </h4>

      {/* Footer: Assignee, Deadline & Quick Timer */}
      <div className="flex items-center justify-between pt-2 border-t border-border/40 text-[10px]">
        <div className="flex items-center gap-1.5 min-w-0">
          {task.assignee ? (
            <div
              className="flex items-center gap-1.5 min-w-0"
              title={task.assignee.full_name || task.assignee.email}
            >
              <Avatar
                name={task.assignee.full_name || task.assignee.email}
                src={task.assignee.avatar_url}
                size="xs"
              />
              <span className="text-muted-foreground truncate max-w-[80px]">
                {task.assignee.full_name?.split(" ")[0] ||
                  task.assignee.email.split("@")[0]}
              </span>
            </div>
          ) : (
            <span className="text-muted-foreground/60 italic">Unassigned</span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {task.deadline && (
            <Badge
              variant={isOverdue ? "danger" : "default"}
              size="sm"
              className="font-mono flex items-center gap-1"
            >
              <Calendar className="w-2.5 h-2.5" />
              {formatDate(task.deadline)}
            </Badge>
          )}

          <Tooltip label="Start focus timer">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                startTimer(task.id, task.title);
              }}
              aria-label="Start focus timer on this task"
              className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 min-w-[32px] min-h-[32px] flex items-center justify-center hover:bg-surface rounded text-brand-teal motion-fast focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-teal"
            >
              <Play className="w-3.5 h-3.5" />
            </button>
          </Tooltip>
        </div>
      </div>
    </motion.div>
  );
}
