// src/stores/activityStore.ts
import { create } from "zustand";
import { supabase } from "@/lib/supabase/client";
import { ActivityLog } from "@/lib/types/database";

interface ActivityState {
  activities: ActivityLog[];
  recentActivities: ActivityLog[];
  isLoading: boolean;
  page: number;
  hasMore: boolean;
  filterEntity: string | null;
  filterUser: string | null;
  error: string | null;

  fetchRecentActivities: (teamId: string) => Promise<void>;
  fetchActivities: (teamId: string, page?: number, append?: boolean) => Promise<void>;
  setFilterEntity: (entity: string | null) => void;
  setFilterUser: (userId: string | null) => void;
  handleRealtimeActivity: (newActivity: ActivityLog) => void;
}

export const useActivityStore = create<ActivityState>((set, get) => ({
  activities: [],
  recentActivities: [],
  isLoading: false,
  page: 1,
  hasMore: true,
  filterEntity: null,
  filterUser: null,
  error: null,

  fetchRecentActivities: async (teamId: string) => {
    try {
      const { data, error } = await supabase
        .from("activity_log")
        .select("*, user:profiles(*)")
        .eq("team_id", teamId)
        .order("created_at", { ascending: false })
        .limit(15);

      if (error) throw error;

      set({ recentActivities: (data as ActivityLog[]) || [] });
    } catch (err: any) {
      console.error("fetchRecentActivities error:", err);
    }
  },

  fetchActivities: async (teamId: string, page = 1, append = false) => {
    try {
      set({ isLoading: true, error: null });
      const pageSize = 20;
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      let query = supabase
        .from("activity_log")
        .select("*, user:profiles(*)", { count: "exact" })
        .eq("team_id", teamId)
        .order("created_at", { ascending: false })
        .range(from, to);

      const { filterEntity, filterUser } = get();
      if (filterEntity) {
        query = query.eq("entity_type", filterEntity);
      }
      if (filterUser) {
        query = query.eq("user_id", filterUser);
      }

      const { data, count, error } = await query;
      if (error) throw error;

      const items = (data as ActivityLog[]) || [];
      const hasMore = count ? from + items.length < count : items.length === pageSize;

      set((state) => ({
        activities: append ? [...state.activities, ...items] : items,
        page,
        hasMore,
        isLoading: false,
      }));
    } catch (err: any) {
      console.error("fetchActivities error:", err);
      set({ isLoading: false, error: err.message });
    }
  },

  setFilterEntity: (entity) => {
    set({ filterEntity: entity });
  },

  setFilterUser: (userId) => {
    set({ filterUser: userId });
  },

  handleRealtimeActivity: (newActivity) => {
    set((state) => ({
      recentActivities: [newActivity, ...state.recentActivities.slice(0, 14)],
      activities: [newActivity, ...state.activities],
    }));
  },
}));
