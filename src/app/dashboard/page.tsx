// src/app/dashboard/page.tsx
"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { OnboardingChecklist } from "@/components/dashboard/OnboardingChecklist";
import { TeamLivePresence } from "@/components/dashboard/TeamLivePresence";
import { ProjectPipeline } from "@/components/dashboard/ProjectPipeline";
import { RecentActivityFeed } from "@/components/dashboard/RecentActivityFeed";
import { CountUp } from "@/components/common/CountUp";
import { useTaskStore } from "@/stores/taskStore";
import { useGoalStore } from "@/stores/goalStore";
import { useResourceStore } from "@/stores/resourceStore";
import { useAuthStore } from "@/stores/authStore";
import { CheckSquare, Target, Network, Users } from "lucide-react";

export default function DashboardPage() {
  const { tasks } = useTaskStore();
  const { goals } = useGoalStore();
  const { resources } = useResourceStore();
  const { teamMembers } = useAuthStore();

  const activeTasksCount = tasks.filter((t) => t.status !== "done").length;
  const activeMembersCount = teamMembers.filter((m) => m.status === "active").length;

  const stats = [
    {
      label: "Active Tasks",
      value: activeTasksCount,
      icon: CheckSquare,
      accent: "text-brand-teal",
    },
    {
      label: "Team Goals",
      value: goals.length,
      icon: Target,
      accent: "text-brand-violet",
    },
    {
      label: "Knowledge Nodes",
      value: resources.length,
      icon: Network,
      accent: "text-brand-amber",
    },
    {
      label: "Active Teammates",
      value: activeMembersCount,
      icon: Users,
      accent: "text-brand-teal",
    },
  ];

  return (
    <AppShell>
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* First-Run Onboarding Checklist */}
        <OnboardingChecklist />

        {/* Summary Stats with CountUp */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="bg-surface border border-border rounded-lg p-4 flex items-center justify-between"
              >
                <div>
                  <p className="text-[11px] font-mono text-muted-foreground/80">
                    {stat.label}
                  </p>
                  <p className="text-2xl font-semibold text-foreground mt-1 font-mono">
                    <CountUp value={stat.value} />
                  </p>
                </div>
                <div className="w-9 h-9 rounded bg-surface-elevated border border-border flex items-center justify-center shrink-0">
                  <Icon className={`w-4 h-4 ${stat.accent}`} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Module 1 Part A: Teammates Live Presence */}
        <TeamLivePresence />

        {/* Module 1 Part B: Horizontal Project Pipeline */}
        <ProjectPipeline />

        {/* Module 1 Part C: Last 15 Activity Log Entries */}
        <RecentActivityFeed />
      </div>
    </AppShell>
  );
}
