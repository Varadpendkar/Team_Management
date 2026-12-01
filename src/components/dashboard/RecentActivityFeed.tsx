// src/components/dashboard/RecentActivityFeed.tsx
"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useActivityStore } from "@/stores/activityStore";
import { useAuthStore } from "@/stores/authStore";
import { Avatar } from "@/components/common/Avatar";
import { Badge } from "@/components/common/Badge";
import { formatRelativeTime } from "@/lib/utils";
import { ArrowRight, Activity, CheckCircle2, Bookmark, Target } from "lucide-react";

export function RecentActivityFeed() {
  const currentTeam = useAuthStore((s) => s.currentTeam);
  const { recentActivities, fetchRecentActivities } = useActivityStore();

  useEffect(() => {
    if (currentTeam?.id) {
      fetchRecentActivities(currentTeam.id);
    }
  }, [currentTeam?.id, fetchRecentActivities]);

  const getEntityIcon = (type: string) => {
    switch (type) {
      case "task":
        return <CheckCircle2 className="w-3.5 h-3.5 text-brand-teal" />;
      case "goal":
        return <Target className="w-3.5 h-3.5 text-brand-violet" />;
      case "resource":
        return <Bookmark className="w-3.5 h-3.5 text-brand-amber" />;
      default:
        return <Activity className="w-3.5 h-3.5 text-muted-foreground" />;
    }
  };

  return (
    <div className="bg-surface border border-border rounded-lg p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Recent Activity</h2>
          <p className="text-xs text-muted-foreground">Automated database audit feed (last 15 events)</p>
        </div>
        <Link
          href="/activity"
          className="flex items-center gap-1 text-xs text-brand-teal hover:underline font-medium"
        >
          View all <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      <div className="space-y-2.5">
        {recentActivities.length === 0 ? (
          <div className="text-center py-8 text-xs text-muted-foreground/60">
            No recent activity logged yet.
          </div>
        ) : (
          recentActivities.map((log) => {
            const userName = log.user?.full_name || log.user?.email?.split("@")[0] || "Teammate";
            const entityTitle = log.details?.title || `${log.entity_type} #${log.entity_id.slice(0, 6)}`;

            return (
              <div
                key={log.id}
                className="flex items-start gap-3 p-2.5 bg-surface-elevated/40 hover:bg-surface-elevated border border-border/50 rounded transition-colors"
              >
                <Avatar name={userName} src={log.user?.avatar_url} size="xs" className="mt-0.5" />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-medium text-foreground">{userName}</span>
                    <Badge variant={log.action === "created" ? "teal" : log.action === "status_changed" ? "amber" : "default"} size="sm" className="font-mono">
                      {log.action.replace("_", " ")}
                    </Badge>
                    <span className="text-[10px] text-muted-foreground ml-auto shrink-0 font-mono">
                      {formatRelativeTime(log.created_at)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 mt-1 text-xs text-muted-foreground">
                    {getEntityIcon(log.entity_type)}
                    <span className="truncate text-foreground font-medium">{entityTitle}</span>
                    {log.details?.from && log.details?.to && (
                      <span className="text-[10px] text-muted-foreground shrink-0 font-mono">
                        ({log.details.from} → {log.details.to})
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
