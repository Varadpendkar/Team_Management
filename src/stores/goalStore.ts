// src/stores/goalStore.ts
import { create } from "zustand";
import { supabase } from "@/lib/supabase/client";
import { Goal } from "@/lib/types/database";

interface GoalState {
  goals: Goal[];
  isLoading: boolean;
  error: string | null;

  fetchGoals: (teamId: string) => Promise<void>;
  createGoal: (goalData: { team_id: string; title: string; owner_id?: string | null; parent_goal_id?: string | null; target_date?: string | null; progress?: number }) => Promise<{ success: boolean; error?: string }>;
  updateGoal: (goalId: string, updates: Partial<Goal>) => Promise<{ success: boolean; error?: string }>;
  deleteGoal: (goalId: string) => Promise<{ success: boolean; error?: string }>;
}

export const useGoalStore = create<GoalState>((set, get) => ({
  goals: [],
  isLoading: false,
  error: null,

  fetchGoals: async (teamId: string) => {
    try {
      set({ isLoading: true, error: null });

      const { data, error } = await supabase
        .from("goals")
        .select("*, owner:profiles(*)")
        .eq("team_id", teamId)
        .order("created_at", { ascending: true });

      if (error) throw error;

      // Build hierarchy: root goals and sub_goals (milestones)
      const allGoals = (data as Goal[]) || [];
      const rootGoals: Goal[] = [];
      const goalMap = new Map<string, Goal>();

      allGoals.forEach((g) => {
        goalMap.set(g.id, { ...g, sub_goals: [] });
      });

      allGoals.forEach((g) => {
        const goalWithSubs = goalMap.get(g.id)!;
        if (g.parent_goal_id && goalMap.has(g.parent_goal_id)) {
          const parent = goalMap.get(g.parent_goal_id)!;
          parent.sub_goals = parent.sub_goals || [];
          parent.sub_goals.push(goalWithSubs);
        } else {
          rootGoals.push(goalWithSubs);
        }
      });

      set({ goals: rootGoals, isLoading: false });
    } catch (err: any) {
      console.error("fetchGoals error:", err);
      set({ isLoading: false, error: err.message });
    }
  },

  createGoal: async (goalData) => {
    try {
      const { data, error } = await supabase
        .from("goals")
        .insert({
          team_id: goalData.team_id,
          title: goalData.title,
          owner_id: goalData.owner_id || null,
          parent_goal_id: goalData.parent_goal_id || null,
          target_date: goalData.target_date || null,
          progress: goalData.progress || 0,
        })
        .select("*, owner:profiles(*)")
        .single();

      if (error) throw error;

      // Sync parent progress if milestone added
      if (goalData.parent_goal_id) {
        await supabase.rpc("sync_goal_progress", { p_goal_id: goalData.parent_goal_id });
      }

      // Re-fetch tree
      await get().fetchGoals(goalData.team_id);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  updateGoal: async (goalId, updates) => {
    try {
      const { data, error } = await supabase
        .from("goals")
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq("id", goalId)
        .select("*")
        .single();

      if (error) throw error;

      if (data.parent_goal_id) {
        await supabase.rpc("sync_goal_progress", { p_goal_id: data.parent_goal_id });
      }

      const teamId = data.team_id;
      await get().fetchGoals(teamId);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  deleteGoal: async (goalId) => {
    try {
      const { data: goal } = await supabase.from("goals").select("team_id, parent_goal_id").eq("id", goalId).single();
      const { error } = await supabase.from("goals").delete().eq("id", goalId);
      if (error) throw error;

      if (goal?.parent_goal_id) {
        await supabase.rpc("sync_goal_progress", { p_goal_id: goal.parent_goal_id });
      }

      if (goal?.team_id) {
        await get().fetchGoals(goal.team_id);
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },
}));
