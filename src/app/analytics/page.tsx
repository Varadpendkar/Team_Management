// src/app/analytics/page.tsx
"use client";

import React, { useEffect } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { WeeklyFocusChart } from "@/components/analytics/WeeklyFocusChart";
import { FocusTimerComponent } from "@/components/analytics/FocusTimerComponent";
import { WorkloadView } from "@/components/analytics/WorkloadView";
import { useAnalyticsStore } from "@/stores/analyticsStore";
import { BarChart3 } from "lucide-react";

export default function AnalyticsPage() {
  const { focusSessions, fetchFocusSessions } = useAnalyticsStore();

  useEffect(() => {
    fetchFocusSessions();
  }, [fetchFocusSessions]);

  return (
    <AppShell>
      <div className="space-y-6 max-w-6xl mx-auto">
        {/* Header Bar */}
        <div className="pb-3 border-b border-border">
          <h1 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-brand-teal" />
            Workload & Focus Analytics
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Deep focus timer, team weekly focus hours, and live workload allocation
          </p>
        </div>

        {/* 1. Focus Timer Component */}
        <FocusTimerComponent />

        {/* 2. Recharts Bar Chart */}
        <WeeklyFocusChart sessions={focusSessions} />

        {/* 3. Team Workload View */}
        <WorkloadView />
      </div>
    </AppShell>
  );
}
