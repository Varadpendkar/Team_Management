// src/components/analytics/WorkloadView.tsx
"use client";

import React from "react";
import { useTaskStore } from "@/stores/taskStore";
import { useAuthStore } from "@/stores/authStore";
import { Avatar } from "@/components/common/Avatar";
import { Badge } from "@/components/common/Badge";
import { CountUp } from "@/components/common/CountUp";
import { CheckCircle2, Clock, Calendar } from "lucide-react";

export function WorkloadView() {
  const { tasks } = useTaskStore();
  const { teamMembers } = useAuthStore();

  const activeMembers = teamMembers.filter((m) => m.status === "active");

  return (
    <div className="bg-surface border border-border rounded-lg p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Team Workload Distribution</h3>
          <p className="text-xs text-muted-foreground">Task count, logged actual hours, and active assignments per teammate</p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-border/80 text-muted-foreground">
              <th className="pb-3 font-medium">Teammate</th>
              <th className="pb-3 font-medium">Active Tasks</th>
              <th className="pb-3 font-medium">In Progress</th>
              <th className="pb-3 font-medium">Hours Logged</th>
              <th className="pb-3 font-medium">Upcoming Deadlines</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {activeMembers.map((member) => {
              const memberTasks = tasks.filter((t) => t.assignee_id === member.user_id);
              const activeCount = memberTasks.filter((t) => t.status !== "done").length;
              const inProgressCount = memberTasks.filter((t) => t.status === "in_progress").length;
              const totalHours = memberTasks.reduce((sum, t) => sum + (t.actual_hours || 0), 0);
              const name = member.profile?.full_name || member.email;

              // Upcoming deadlines in next 7 days
              const now = Date.now();
              const upcomingDeadlines = memberTasks.filter(
                (t) =>
                  t.deadline &&
                  new Date(t.deadline).getTime() >= now &&
                  new Date(t.deadline).getTime() <= now + 7 * 86400000 &&
                  t.status !== "done"
              );

              return (
                <tr key={member.id} className="hover:bg-surface-elevated/40 transition-colors">
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <Avatar name={name} src={member.profile?.avatar_url} size="xs" />
                      <div>
                        <p className="font-medium text-foreground">{name}</p>
                        <p className="text-[10px] text-muted-foreground font-mono capitalize">{member.role}</p>
                      </div>
                    </div>
                  </td>

                  <td className="py-3">
                    <span className="font-mono font-medium text-foreground">
                      <CountUp value={activeCount} /> tasks
                    </span>
                  </td>

                  <td className="py-3">
                    {inProgressCount > 0 ? (
                      <Badge variant="teal" size="sm">
                        {inProgressCount} active
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground/60 text-[11px]">—</span>
                    )}
                  </td>

                  <td className="py-3">
                    <span className="font-mono text-muted-foreground">
                      <CountUp value={totalHours} decimals={totalHours % 1 === 0 ? 0 : 1} suffix="h" />
                    </span>
                  </td>

                  <td className="py-3">
                    {upcomingDeadlines.length > 0 ? (
                      <Badge variant="amber" size="sm" className="font-mono">
                        {upcomingDeadlines.length} due this week
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground/60 text-[11px]">None</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
