// src/components/analytics/WeeklyFocusChart.tsx
"use client";

import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { FocusSession } from "@/lib/types/database";
import { useAuthStore } from "@/stores/authStore";

interface WeeklyFocusChartProps {
  sessions: FocusSession[];
}

export function WeeklyFocusChart({ sessions }: WeeklyFocusChartProps) {
  const { teamMembers } = useAuthStore();

  // Aggregate weekly focus hours per team member
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

  const memberHoursMap: Record<string, { name: string; hours: number }> = {};

  teamMembers.forEach((m) => {
    if (m.user_id && m.status === "active") {
      const name = m.profile?.full_name?.split(" ")[0] || m.email.split("@")[0];
      memberHoursMap[m.user_id] = { name, hours: 0 };
    }
  });

  sessions.forEach((s) => {
    const sessionDate = new Date(s.started_at);
    if (sessionDate >= oneWeekAgo && memberHoursMap[s.user_id]) {
      memberHoursMap[s.user_id].hours += s.duration_seconds / 3600;
    }
  });

  const chartData = Object.values(memberHoursMap).map((m) => ({
    name: m.name,
    hours: Number(m.hours.toFixed(1)),
  }));

  return (
    <div className="bg-surface border border-border rounded-lg p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Weekly Focus Hours per Member</h3>
          <p className="text-xs text-muted-foreground">Aggregated focus sessions logged this past week</p>
        </div>
      </div>

      <div className="h-64 w-full">
        {chartData.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-muted-foreground/60">
            No focus session data recorded yet.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1F2126" vertical={false} />
              <XAxis
                dataKey="name"
                stroke="#71717A"
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: "#27292F" }}
              />
              <YAxis
                stroke="#71717A"
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: "#27292F" }}
                unit="h"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#141518",
                  borderColor: "#27292F",
                  borderRadius: "6px",
                  fontSize: "12px",
                  color: "#F4F4F5",
                }}
                itemStyle={{ color: "#14B8A6" }}
                formatter={(value: any) => [`${value} hours`, "Focus Time"]}
              />
              <Bar dataKey="hours" fill="#14B8A6" radius={[4, 4, 0, 0]} maxBarSize={48} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
