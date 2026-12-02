// src/components/dashboard/TeamLivePresence.tsx
"use client";

import React from "react";
import { useAuthStore } from "@/stores/authStore";
import { useTaskStore } from "@/stores/taskStore";
import { Avatar } from "@/components/common/Avatar";
import { Badge } from "@/components/common/Badge";
import { Skeleton } from "@/components/common/Skeleton";
import { CountUp } from "@/components/common/CountUp";
import { Clock } from "lucide-react";

export function TeamLivePresence() {
  const { teamMembers, isLoading: authLoading } = useAuthStore();
  const { tasks, isLoading: tasksLoading } = useTaskStore();

  const activeMembers = teamMembers.filter((m) => m.status === "active");

  return (
    <div className="bg-surface border border-border rounded-lg p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Live Team Presence</h2>
          <p className="text-[11px] text-muted-foreground/80">
            Teammates&apos; current active tasks via Realtime
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs text-brand-teal font-mono">
          <span className="w-2 h-2 rounded-full bg-brand-teal animate-pulse" />
          <CountUp value={activeMembers.length} /> active
        </span>
      </div>

      {authLoading || (tasksLoading && tasks.length === 0 && activeMembers.length === 0) ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {activeMembers.map((member) => {
            const inProgressTask = tasks.find(
              (t) => t.assignee_id === member.user_id && t.status === "in_progress"
            );
            const currentTask =
              inProgressTask ||
              tasks.find(
                (t) => t.assignee_id === member.user_id && t.status !== "done"
              );

            const name = member.profile?.full_name || member.email.split("@")[0];

            return (
              <div
                key={member.id}
                className="bg-surface-elevated border border-border rounded p-3.5 flex flex-col justify-between hover:border-border-strong motion-fast"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <Avatar name={name} src={member.profile?.avatar_url} size="sm" />
                    <div className="truncate">
                      <p className="text-xs font-medium text-foreground truncate">
                        {name}
                      </p>
                      <p className="text-[10px] text-muted-foreground/75 capitalize font-mono">
                        {member.role}
                      </p>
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

                <div className="pt-2.5 border-t border-border/50">
                  {currentTask ? (
                    <div className="space-y-1">
                      <p
                        className="text-sm font-semibold text-foreground leading-snug truncate"
                        title={currentTask.title}
                      >
                        {currentTask.title}
                      </p>
                      {currentTask.project && (
                        <p className="text-[10px] text-muted-foreground/75 truncate font-mono">
                          {currentTask.project.name}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-muted-foreground/60 italic flex items-center gap-1.5 text-xs">
                      <Clock className="w-3.5 h-3.5" /> No active task assigned
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
