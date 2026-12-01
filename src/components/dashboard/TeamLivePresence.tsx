// src/components/dashboard/TeamLivePresence.tsx
"use client";

import React from "react";
import { useAuthStore } from "@/stores/authStore";
import { useTaskStore } from "@/stores/taskStore";
import { Avatar } from "@/components/common/Avatar";
import { Badge } from "@/components/common/Badge";
import { Clock } from "lucide-react";

export function TeamLivePresence() {
  const teamMembers = useAuthStore((s) => s.teamMembers);
  const tasks = useTaskStore((s) => s.tasks);

  // Active members only
  const activeMembers = teamMembers.filter((m) => m.status === "active");

  return (
    <div className="bg-surface border border-border rounded-lg p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Live Team Presence</h2>
          <p className="text-xs text-muted-foreground">Teammates&apos; current active tasks via Realtime</p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs text-brand-teal font-mono">
          <span className="w-2 h-2 rounded-full bg-brand-teal animate-pulse" />
          {activeMembers.length} active
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {activeMembers.map((member) => {
          // Find in-progress task for this user
          const inProgressTask = tasks.find(
            (t) => t.assignee_id === member.user_id && t.status === "in_progress"
          );
          // If no in_progress task, find latest assigned task
          const currentTask = inProgressTask || tasks.find(
            (t) => t.assignee_id === member.user_id && t.status !== "done"
          );

          const name = member.profile?.full_name || member.email.split("@")[0];

          return (
            <div
              key={member.id}
              className="bg-surface-elevated border border-border rounded p-3 flex flex-col justify-between hover:border-border-strong transition-colors"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Avatar name={name} src={member.profile?.avatar_url} size="sm" />
                  <div className="truncate">
                    <p className="text-xs font-medium text-foreground truncate">{name}</p>
                    <p className="text-[10px] text-muted-foreground capitalize font-mono">{member.role}</p>
                  </div>
                </div>

                {inProgressTask ? (
                  <Badge variant="teal" size="sm">
                    In Progress
                  </Badge>
                ) : currentTask ? (
                  <Badge variant="default" size="sm" className="capitalize">
                    {currentTask.status.replace("_", " ")}
                  </Badge>
                ) : (
                  <Badge variant="outline" size="sm">
                    Available
                  </Badge>
                )}
              </div>

              <div className="pt-2 border-t border-border/50 text-[11px]">
                {currentTask ? (
                  <div className="space-y-1">
                    <p className="text-foreground font-medium truncate" title={currentTask.title}>
                      {currentTask.title}
                    </p>
                    {currentTask.project && (
                      <p className="text-[10px] text-muted-foreground truncate">
                        Project: {currentTask.project.name}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-muted-foreground/60 italic flex items-center gap-1 text-[11px]">
                    <Clock className="w-3 h-3" /> No active task assigned
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
