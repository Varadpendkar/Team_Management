// src/components/layout/Sidebar.tsx
"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CheckSquare,
  Target,
  Network,
  Calendar,
  BarChart3,
  Activity,
  Users,
  ChevronLeft,
  ChevronRight,
  Shield,
  Eye,
  UserCheck,
} from "lucide-react";
import { useAuthStore } from "@/stores/authStore";
import { useUiStore } from "@/stores/uiStore";
import { Badge } from "@/components/common/Badge";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const pathname = usePathname();
  const { currentTeam, membership } = useAuthStore();
  const { isSidebarCollapsed, toggleSidebar, isOnline } = useUiStore();

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/tasks", label: "Tasks & Kanban", icon: CheckSquare },
    { href: "/goals", label: "Goals & OKRs", icon: Target },
    { href: "/resources", label: "Knowledge Graph", icon: Network },
    { href: "/meetings", label: "Meetings & Notes", icon: Calendar },
    { href: "/analytics", label: "Workload & Focus", icon: BarChart3 },
    { href: "/activity", label: "Activity Feed", icon: Activity },
    { href: "/settings", label: "Team & Roles", icon: Users },
  ];

  const role = membership?.role;

  return (
    <aside
      className={cn(
        "h-screen bg-surface border-r border-border flex flex-col transition-all duration-200 z-30 shrink-0",
        isSidebarCollapsed ? "w-16" : "w-60"
      )}
    >
      {/* Brand & Team Header */}
      <div className="h-14 border-b border-border flex items-center justify-between px-3.5">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-7 h-7 rounded bg-brand-teal flex items-center justify-center font-bold text-black text-xs shrink-0">
            BP
          </div>
          {!isSidebarCollapsed && (
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-semibold text-foreground truncate">
                {currentTeam?.name || "BrandPulse"}
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span
                  className={cn(
                    "w-1.5 h-1.5 rounded-full shrink-0",
                    isOnline ? "bg-emerald-500" : "bg-brand-amber"
                  )}
                />
                <span className="text-[10px] text-muted-foreground truncate">
                  {isOnline ? "Live Sync" : "Reconnecting"}
                </span>
              </div>
            </div>
          )}
        </div>

        <button
          onClick={toggleSidebar}
          aria-label={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="text-muted-foreground hover:text-foreground p-1 rounded hover:bg-surface-elevated transition-colors"
        >
          {isSidebarCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Role Indicator Banner */}
      {!isSidebarCollapsed && role && (
        <div className="px-3.5 py-2 border-b border-border bg-surface-subtle flex items-center justify-between">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
            Role
          </span>
          <Badge
            variant={role === "admin" ? "teal" : role === "member" ? "violet" : "amber"}
            size="sm"
            className="capitalize"
          >
            {role === "admin" && <Shield className="w-2.5 h-2.5 mr-1 inline" />}
            {role === "member" && <UserCheck className="w-2.5 h-2.5 mr-1 inline" />}
            {role === "client_viewer" && <Eye className="w-2.5 h-2.5 mr-1 inline" />}
            {role.replace("_", " ")}
          </Badge>
        </div>
      )}

      {/* Navigation Items */}
      <nav className="flex-1 px-2 py-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              title={isSidebarCollapsed ? item.label : undefined}
              className={cn(
                "flex items-center gap-3 px-2.5 py-2 rounded text-xs font-medium transition-colors",
                isActive
                  ? "bg-surface-elevated text-brand-teal border border-border"
                  : "text-muted-foreground hover:text-foreground hover:bg-surface-hover"
              )}
            >
              <Icon
                className={cn(
                  "w-4 h-4 shrink-0",
                  isActive ? "text-brand-teal" : "text-muted-foreground"
                )}
              />
              {!isSidebarCollapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Workspace Footer Info */}
      {!isSidebarCollapsed && (
        <div className="p-3 border-t border-border bg-surface-subtle text-[11px] text-muted-foreground">
          <div className="flex justify-between items-center mb-1">
            <span className="font-mono">BrandPulse Tracker</span>
            <span className="text-[9px] bg-surface-elevated px-1 py-0.5 rounded border border-border">v2.0</span>
          </div>
          <p className="text-[10px] text-muted-foreground/70">
            Multi-user sync active
          </p>
        </div>
      )}
    </aside>
  );
}
