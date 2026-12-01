// src/components/tasks/TaskCard.tsx
"use client";

import React from "react";
import { Task } from "@/lib/types/database";
import { Avatar } from "@/components/common/Avatar";
import { Badge } from "@/components/common/Badge";
import { formatDate } from "@/lib/utils";
import { Calendar, Play, CheckCircle2 } from "lucide-react";
import { useAnalyticsStore } from "@/stores/analyticsStore";

interface TaskCardProps {
  task: Task;
  onSelect: (task: Task) => void;
  onDragStart: (e: React.DragEvent, task: Task) => void;
  onDragOver: (e: React.DragEvent, task: Task) => void;
}

export function TaskCard({ task, onSelect, onDragStart, onDragOver }: TaskCardProps) {
  const { startTimer } = useAnalyticsStore();

  const isOverdue = task.deadline && new Date(task.deadline).getTime() < Date.now() && task.status !== "done";

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, task)}
      onDragOver={(e) => onDragOver(e, task)}
      onClick={() => onSelect(task)}
      className="bg-surface-elevated hover:bg-surface-hover border border-border rounded p-3 cursor-grab active:cursor-grabbing transition-all select-none group relative"
    >
      {/* Project badge */}
      {task.project && (
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[10px] font-medium text-muted-foreground truncate uppercase tracking-wider">
            {task.project.name}
          </span>
          {task.actual_hours > 0 && (
            <span className="text-[10px] font-mono text-muted-foreground">
              {task.actual_hours}h
            </span>
          )}
        </div>
      )}

      {/* Task title */}
      <h4 className="text-xs font-medium text-foreground mb-2.5 leading-snug">
        {task.title}
      </h4>

      {/* Footer: Assignee, Deadline & Quick Timer */}
      <div className="flex items-center justify-between pt-2 border-t border-border/40 text-[10px]">
        <div className="flex items-center gap-1.5">
          {task.assignee ? (
            <div className="flex items-center gap-1.5" title={task.assignee.full_name || task.assignee.email}>
              <Avatar
                name={task.assignee.full_name || task.assignee.email}
                src={task.assignee.avatar_url}
                size="xs"
              />
              <span className="text-muted-foreground truncate max-w-[80px]">
                {task.assignee.full_name?.split(" ")[0] || task.assignee.email.split("@")[0]}
              </span>
            </div>
          ) : (
            <span className="text-muted-foreground/60 italic">Unassigned</span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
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

          {/* Quick Focus Timer Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              startTimer(task.id, task.title);
            }}
            title="Start focus timer on this task"
            className="opacity-0 group-hover:opacity-100 p-1 hover:bg-surface rounded text-brand-teal transition-opacity"
          >
            <Play className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
}
