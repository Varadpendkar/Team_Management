// src/components/realtime/RealtimeProvider.tsx
"use client";

import React, { useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase/client";
import { useAuthStore } from "@/stores/authStore";
import { useTaskStore } from "@/stores/taskStore";
import { useActivityStore } from "@/stores/activityStore";
import { useResourceStore } from "@/stores/resourceStore";
import { useGoalStore } from "@/stores/goalStore";
import { useUiStore } from "@/stores/uiStore";

export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const currentTeam = useAuthStore((s) => s.currentTeam);
  const revalidateAuth = useAuthStore((s) => s.revalidate);
  const fetchTasksAndProjects = useTaskStore((s) => s.fetchTasksAndProjects);
  const handleRealtimeTaskChange = useTaskStore((s) => s.handleRealtimeTaskChange);
  const fetchRecentActivities = useActivityStore((s) => s.fetchRecentActivities);
  const handleRealtimeActivity = useActivityStore((s) => s.handleRealtimeActivity);
  const fetchResources = useResourceStore((s) => s.fetchResources);
  const fetchGoals = useGoalStore((s) => s.fetchGoals);
  const { setIsOnline, setIsReconnecting } = useUiStore();

  const teamId = currentTeam?.id;
  const channelRef = useRef<any>(null);

  // Canonical state re-fetcher for reconnects and visibility recovery
  const revalidateCanonicalState = async () => {
    if (!teamId) return;
    setIsReconnecting(true);
    try {
      await Promise.all([
        fetchTasksAndProjects(teamId),
        fetchRecentActivities(teamId),
        fetchResources(teamId),
        fetchGoals(teamId),
        revalidateAuth(),
      ]);
    } catch (err) {
      console.error("Canonical revalidation error:", err);
    } finally {
      setIsReconnecting(false);
      setIsOnline(true);
    }
  };

  useEffect(() => {
    if (!teamId) return;

    // Initial load of canonical state
    revalidateCanonicalState();

    // Setup Supabase Realtime channel
    const channelName = `brandpulse_team_${teamId}`;
    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "tasks",
        },
        (payload) => {
          handleRealtimeTaskChange(payload);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "activity_log",
          filter: `team_id=eq.${teamId}`,
        },
        (payload) => {
          handleRealtimeActivity(payload.new as any);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "resources",
          filter: `team_id=eq.${teamId}`,
        },
        () => {
          fetchResources(teamId);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "team_members",
          filter: `team_id=eq.${teamId}`,
        },
        () => {
          revalidateAuth();
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setIsOnline(true);
        } else if (status === "CLOSED" || status === "CHANNEL_ERROR") {
          setIsOnline(false);
        }
      });

    channelRef.current = channel;

    // Handle Network Online/Offline
    const handleOnline = () => {
      setIsOnline(true);
      revalidateCanonicalState();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    // Handle Laptop wake from sleep / Tab refocus
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        revalidateCanonicalState();
      }
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [teamId]);

  return <>{children}</>;
}
