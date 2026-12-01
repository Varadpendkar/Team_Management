// src/stores/analyticsStore.ts
import { create } from "zustand";
import { supabase } from "@/lib/supabase/client";
import { FocusSession } from "@/lib/types/database";

interface TimerState {
  taskId: string | null;
  taskTitle: string | null;
  elapsedSeconds: number;
  isRunning: boolean;
  intervalId?: any;
}

interface AnalyticsState {
  focusSessions: FocusSession[];
  timer: TimerState;
  isLoading: boolean;
  error: string | null;

  fetchFocusSessions: () => Promise<void>;
  startTimer: (taskId?: string | null, taskTitle?: string | null) => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  stopAndSaveTimer: (userId: string) => Promise<{ success: boolean; error?: string }>;
  resetTimer: () => void;
  tickTimer: () => void;
}

export const useAnalyticsStore = create<AnalyticsState>((set, get) => ({
  focusSessions: [],
  timer: {
    taskId: null,
    taskTitle: null,
    elapsedSeconds: 0,
    isRunning: false,
  },
  isLoading: false,
  error: null,

  fetchFocusSessions: async () => {
    try {
      set({ isLoading: true, error: null });

      // Fetch sessions for the past 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data, error } = await supabase
        .from("focus_sessions")
        .select("*, task:tasks(title), user:profiles(*)")
        .gte("started_at", thirtyDaysAgo.toISOString())
        .order("started_at", { ascending: false });

      if (error) throw error;

      set({
        focusSessions: (data as FocusSession[]) || [],
        isLoading: false,
      });
    } catch (err: any) {
      console.error("fetchFocusSessions error:", err);
      set({ isLoading: false, error: err.message });
    }
  },

  startTimer: (taskId = null, taskTitle = null) => {
    const currentTimer = get().timer;
    if (currentTimer.isRunning) return;

    set({
      timer: {
        taskId,
        taskTitle,
        elapsedSeconds: currentTimer.elapsedSeconds,
        isRunning: true,
      },
    });
  },

  pauseTimer: () => {
    set((state) => ({
      timer: {
        ...state.timer,
        isRunning: false,
      },
    }));
  },

  resumeTimer: () => {
    set((state) => ({
      timer: {
        ...state.timer,
        isRunning: true,
      },
    }));
  },

  tickTimer: () => {
    const { timer } = get();
    if (timer.isRunning) {
      set({
        timer: {
          ...timer,
          elapsedSeconds: timer.elapsedSeconds + 1,
        },
      });
    }
  },

  stopAndSaveTimer: async (userId: string) => {
    const { timer } = get();
    if (timer.elapsedSeconds < 5) {
      // Discard sessions under 5 seconds
      get().resetTimer();
      return { success: true };
    }

    try {
      const { data, error } = await supabase
        .from("focus_sessions")
        .insert({
          user_id: userId,
          task_id: timer.taskId || null,
          duration_seconds: timer.elapsedSeconds,
          started_at: new Date(Date.now() - timer.elapsedSeconds * 1000).toISOString(),
        })
        .select("*, task:tasks(title), user:profiles(*)")
        .single();

      if (error) throw error;

      set((state) => ({
        focusSessions: [data as FocusSession, ...state.focusSessions],
        timer: {
          taskId: null,
          taskTitle: null,
          elapsedSeconds: 0,
          isRunning: false,
        },
      }));

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  resetTimer: () => {
    set({
      timer: {
        taskId: null,
        taskTitle: null,
        elapsedSeconds: 0,
        isRunning: false,
      },
    });
  },
}));
