// src/app/activity/page.tsx
"use client";

import React, { useEffect } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { useActivityStore } from "@/stores/activityStore";
import { useAuthStore } from "@/stores/authStore";
import { Avatar } from "@/components/common/Avatar";
import { Badge } from "@/components/common/Badge";
import { Skeleton } from "@/components/common/Skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { formatRelativeTime, formatDate } from "@/lib/utils";
import {
  Activity,
  Filter,
  CheckCircle2,
  Target,
  Bookmark,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export default function ActivityPage() {
  const { currentTeam, teamMembers } = useAuthStore();
  const {
    activities,
    isLoading,
    page,
    hasMore,
    filterEntity,
    filterUser,
    fetchActivities,
    setFilterEntity,
    setFilterUser,
  } = useActivityStore();

  const teamId = currentTeam?.id;

  useEffect(() => {
    if (teamId) {
      fetchActivities(teamId, 1);
    }
  }, [teamId, filterEntity, filterUser, fetchActivities]);

  const handleEntityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setFilterEntity(val === "all" ? null : val);
  };

  const handleUserChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setFilterUser(val === "all" ? null : val);
  };

  const handlePrevPage = () => {
    if (page > 1 && teamId) {
      fetchActivities(teamId, page - 1);
    }
  };

  const handleNextPage = () => {
    if (hasMore && teamId) {
      fetchActivities(teamId, page + 1);
    }
  };

  const getEntityIcon = (type: string) => {
    switch (type) {
      case "task":
        return <CheckCircle2 className="w-4 h-4 text-brand-teal" />;
      case "goal":
        return <Target className="w-4 h-4 text-brand-violet" />;
      case "resource":
        return <Bookmark className="w-4 h-4 text-brand-amber" />;
      default:
        return <Activity className="w-4 h-4 text-muted-foreground" />;
    }
  };

  return (
    <AppShell>
      <div className="space-y-6 max-w-5xl mx-auto">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
          <div>
            <h1 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Activity className="w-5 h-5 text-brand-teal" />
              Workspace Activity Feed
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Comprehensive audit trail generated automatically via Postgres triggers
            </p>
          </div>

          {/* Filter Bar */}
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Filter className="w-3.5 h-3.5" />
              <span>Filters:</span>
            </div>

            <select
              value={filterEntity || "all"}
              onChange={handleEntityChange}
              className="bg-surface border border-border rounded px-2.5 py-1 text-xs text-foreground focus:outline-none focus:border-brand-teal capitalize"
            >
              <option value="all">All Entities</option>
              <option value="task">Tasks</option>
              <option value="goal">Goals & OKRs</option>
              <option value="resource">Resources</option>
            </select>

            <select
              value={filterUser || "all"}
              onChange={handleUserChange}
              className="bg-surface border border-border rounded px-2.5 py-1 text-xs text-foreground focus:outline-none focus:border-brand-teal"
            >
              <option value="all">All Teammates</option>
              {teamMembers
                .filter((m) => m.status === "active" && m.user_id)
                .map((m) => (
                  <option key={m.user_id} value={m.user_id!}>
                    {m.profile?.full_name || m.email}
                  </option>
                ))}
            </select>
          </div>
        </div>

        {/* Activity Feed Container */}
        <div className="bg-surface border border-border rounded-lg divide-y divide-border/40">
          {isLoading && activities.length === 0 ? (
            <div className="p-4 space-y-3">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : activities.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No activity logs yet"
              description="Database triggers automatically record activity when tasks, goals, or resources are created or updated."
              className="border-0 rounded-none"
            />
          ) : (
            activities.map((log) => {
              const userName = log.user?.full_name || log.user?.email?.split("@")[0] || "Teammate";
              const title = log.details?.title || `${log.entity_type} #${log.entity_id.slice(0, 8)}`;

              return (
                <div
                  key={log.id}
                  className="p-4 flex items-start gap-3.5 hover:bg-surface-elevated/40 transition-colors"
                >
                  <Avatar name={userName} src={log.user?.avatar_url} size="sm" className="mt-0.5" />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-xs font-semibold text-foreground">{userName}</span>
                      <Badge
                        variant={
                          log.action === "created"
                            ? "teal"
                            : log.action === "status_changed"
                            ? "amber"
                            : "default"
                        }
                        size="sm"
                        className="font-mono text-[10px]"
                      >
                        {log.action.replace("_", " ")}
                      </Badge>
                      <span className="text-[11px] text-muted-foreground font-mono ml-auto shrink-0">
                        {formatDate(log.created_at)} ({formatRelativeTime(log.created_at)})
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      {getEntityIcon(log.entity_type)}
                      <span className="font-medium text-foreground">{title}</span>
                      <span className="text-muted-foreground font-mono text-[10px]">
                        [{log.entity_type}]
                      </span>
                    </div>

                    {/* Change detail chips */}
                    {log.details && (log.details.from || log.details.to || log.details.status) && (
                      <div className="mt-2 text-[11px] text-muted-foreground bg-surface-elevated/70 border border-border/60 rounded px-2.5 py-1.5 inline-block font-mono">
                        {log.details.from && log.details.to ? (
                          <span>
                            State change: <span className="text-muted-foreground">{log.details.from}</span> →{" "}
                            <span className="text-brand-teal font-medium">{log.details.to}</span>
                          </span>
                        ) : (
                          <span>Status: {log.details.status}</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination Controls */}
        <div className="flex items-center justify-between pt-2">
          <button
            onClick={handlePrevPage}
            disabled={page <= 1 || isLoading}
            className="flex items-center gap-1 bg-surface border border-border hover:bg-surface-elevated text-xs font-medium px-3 py-1.5 rounded transition-colors disabled:opacity-40"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Previous
          </button>

          <span className="text-xs text-muted-foreground font-mono">
            Page {page}
          </span>

          <button
            onClick={handleNextPage}
            disabled={!hasMore || isLoading}
            className="flex items-center gap-1 bg-surface border border-border hover:bg-surface-elevated text-xs font-medium px-3 py-1.5 rounded transition-colors disabled:opacity-40"
          >
            Next <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </AppShell>
  );
}
