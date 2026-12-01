// src/app/dashboard/page.tsx
"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { TeamLivePresence } from "@/components/dashboard/TeamLivePresence";
import { ProjectPipeline } from "@/components/dashboard/ProjectPipeline";
import { RecentActivityFeed } from "@/components/dashboard/RecentActivityFeed";

export default function DashboardPage() {
  return (
    <AppShell>
      <div className="space-y-6 max-w-7xl mx-auto">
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
