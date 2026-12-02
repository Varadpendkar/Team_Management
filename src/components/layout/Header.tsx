// src/components/layout/Header.tsx
"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Play, Pause, Square, LogOut, Timer, Search } from "lucide-react";
import { useAuthStore } from "@/stores/authStore";
import { useAnalyticsStore } from "@/stores/analyticsStore";
import { Avatar } from "@/components/common/Avatar";
import { Tooltip } from "@/components/common/Tooltip";
import { formatDuration } from "@/lib/utils";

export function Header() {
  const pathname = usePathname();
  const { user, profile, signOut } = useAuthStore();
  const { timer, tickTimer, pauseTimer, resumeTimer, stopAndSaveTimer } = useAnalyticsStore();

  // Tick timer every second when running
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (timer.isRunning) {
      interval = setInterval(() => {
        tickTimer();
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timer.isRunning, tickTimer]);

  const pageTitles: Record<string, string> = {
    "/dashboard": "Workspace Dashboard",
    "/tasks": "Tasks & Kanban Pipeline",
    "/goals": "Goals & Strategic OKRs",
    "/resources": "Resources & Knowledge Graph",
    "/meetings": "Meetings & Decision Logs",
    "/analytics": "Workload & Focus Analytics",
    "/activity": "Activity Feed",
    "/settings": "Team Members & Permissions",
  };

  const currentTitle = pageTitles[pathname] || "BrandPulse Tracker";

  return (
    <header className="h-14 border-b border-border bg-surface px-5 flex items-center justify-between shrink-0 z-20">
      {/* Title */}
      <div className="flex items-center gap-3">
        <h1 className="text-sm font-semibold text-foreground tracking-tight">
          {currentTitle}
        </h1>
      </div>

      {/* Right controls: Command Palette, Focus Timer & User Menu */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event("open-command-palette"))}
          className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded bg-surface-elevated hover:bg-surface-hover border border-border text-xs text-muted-foreground hover:text-foreground motion-fast focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-teal"
        >
          <Search className="w-3.5 h-3.5" />
          <span>Quick Search</span>
          <kbd className="text-[10px] font-mono bg-surface border border-border px-1.5 py-0.5 rounded ml-1">
            ⌘K
          </kbd>
        </button>

        {/* Global Focus Timer Widget */}
        <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded bg-surface-elevated border border-border text-xs">
          <Timer className="w-3.5 h-3.5 text-brand-teal" />
          <span className="font-mono font-medium text-foreground min-w-[50px]">
            {formatDuration(timer.elapsedSeconds)}
          </span>

          {timer.taskTitle && (
            <span className="max-w-[120px] truncate text-muted-foreground text-[11px] border-l border-border pl-2">
              {timer.taskTitle}
            </span>
          )}

          <div className="flex items-center gap-1 ml-1">
            {timer.isRunning ? (
              <Tooltip label="Pause Focus Session" side="bottom">
                <button
                  onClick={pauseTimer}
                  aria-label="Pause Focus Session"
                  className="min-w-[28px] min-h-[28px] flex items-center justify-center hover:bg-surface-hover rounded text-brand-amber motion-fast focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-teal"
                >
                  <Pause className="w-3 h-3" />
                </button>
              </Tooltip>
            ) : (
              <Tooltip label={timer.elapsedSeconds > 0 ? "Resume Focus Session" : "Start Focus Timer"} side="bottom">
                <button
                  onClick={() => resumeTimer()}
                  aria-label={timer.elapsedSeconds > 0 ? "Resume Focus Session" : "Start Focus Timer"}
                  className="min-w-[28px] min-h-[28px] flex items-center justify-center hover:bg-surface-hover rounded text-brand-teal motion-fast focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-teal"
                >
                  <Play className="w-3 h-3" />
                </button>
              </Tooltip>
            )}

            {timer.elapsedSeconds > 0 && (
              <Tooltip label="Stop & Save Focus Session" side="bottom">
                <button
                  onClick={() => {
                    if (user) {
                      stopAndSaveTimer(user.id);
                    }
                  }}
                  aria-label="Save Focus Session"
                  className="min-w-[28px] min-h-[28px] flex items-center justify-center hover:bg-surface-hover rounded text-red-400 motion-fast focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-teal"
                >
                  <Square className="w-3 h-3" />
                </button>
              </Tooltip>
            )}
          </div>
        </div>

        {/* User Profile & Sign Out */}
        <div className="flex items-center gap-2.5 pl-2 border-l border-border">
          <Avatar
            name={profile?.full_name || user?.email}
            src={profile?.avatar_url}
            size="sm"
          />
          <div className="hidden md:flex flex-col text-left">
            <span className="text-xs font-medium text-foreground leading-none">
              {profile?.full_name || user?.email?.split("@")[0]}
            </span>
            <span className="text-[10px] text-muted-foreground mt-0.5 leading-none">
              {user?.email}
            </span>
          </div>

          <Tooltip label="Sign Out" side="bottom">
            <button
              onClick={() => signOut()}
              aria-label="Sign Out"
              className="text-muted-foreground hover:text-foreground min-w-[32px] min-h-[32px] flex items-center justify-center rounded hover:bg-surface-elevated motion-fast focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-teal"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </Tooltip>
        </div>
      </div>
    </header>
  );
}
