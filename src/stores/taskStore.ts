// src/stores/taskStore.ts
import { create } from "zustand";
import { supabase } from "@/lib/supabase/client";
import { Task, Project, TaskStatus } from "@/lib/types/database";

interface TaskState {
  tasks: Task[];
  projects: Project[];
  selectedTask: Task | null;
  isLoading: boolean;
  error: string | null;

  fetchTasksAndProjects: (teamId: string) => Promise<void>;
  createTask: (taskData: Partial<Task> & { project_id: string; title: string }) => Promise<{ success: boolean; error?: string }>;
  updateTask: (taskId: string, updates: Partial<Task>) => Promise<{ success: boolean; error?: string }>;
  deleteTask: (taskId: string) => Promise<{ success: boolean; error?: string }>;
  
  // Explicitly separate operation 1: Reorder within same column
  reorderWithinColumn: (columnStatus: TaskStatus, orderedTaskIds: string[]) => Promise<{ success: boolean; error?: string }>;
  
  // Explicitly separate operation 2: Move to a different column
  moveToDifferentColumn: (taskId: string, targetStatus: TaskStatus, newPosition: number) => Promise<{ success: boolean; error?: string }>;
  
  selectTask: (task: Task | null) => void;
  createProject: (teamId: string, name: string, status?: Project['status'], clientName?: string) => Promise<{ success: boolean; error?: string }>;
  updateProjectStatus: (projectId: string, status: Project['status']) => Promise<{ success: boolean; error?: string }>;

  // Realtime helper to update local cache on remote changes
  handleRealtimeTaskChange: (payload: any) => void;
}

export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: [],
  projects: [],
  selectedTask: null,
  isLoading: false,
  error: null,

  fetchTasksAndProjects: async (teamId: string) => {
    try {
      set({ isLoading: true, error: null });

      // 1. Fetch Projects for team
      const { data: projects, error: projectsError } = await supabase
        .from("projects")
        .select("*")
        .eq("team_id", teamId)
        .order("created_at", { ascending: true });

      if (projectsError) throw projectsError;

      const projectIds = (projects || []).map((p) => p.id);
      
      let tasks: Task[] = [];
      if (projectIds.length > 0) {
        // 2. Fetch Tasks for these projects
        const { data: tasksData, error: tasksError } = await supabase
          .from("tasks")
          .select("*, assignee:profiles(*), project:projects(*)")
          .in("project_id", projectIds)
          .order("position", { ascending: true });

        if (tasksError) throw tasksError;
        tasks = (tasksData as Task[]) || [];
      }

      set({
        projects: projects || [],
        tasks,
        isLoading: false,
      });
    } catch (err: any) {
      console.error("fetchTasksAndProjects error:", err);
      set({ isLoading: false, error: err.message });
    }
  },

  createTask: async (taskData) => {
    try {
      // Determine position as max position in column + 1
      const columnTasks = get().tasks.filter((t) => t.status === (taskData.status || "todo"));
      const maxPosition = columnTasks.reduce((max, t) => Math.max(max, t.position), -1);
      const position = maxPosition + 1;

      const { data, error } = await supabase
        .from("tasks")
        .insert({
          ...taskData,
          position,
          status: taskData.status || "todo",
        })
        .select("*, assignee:profiles(*), project:projects(*)")
        .single();

      if (error) throw error;

      // Update local cache
      set((state) => ({
        tasks: [...state.tasks, data as Task],
      }));

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  updateTask: async (taskId, updates) => {
    try {
      const { data, error } = await supabase
        .from("tasks")
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq("id", taskId)
        .select("*, assignee:profiles(*), project:projects(*)")
        .single();

      if (error) throw error;

      // Update local state
      set((state) => ({
        tasks: state.tasks.map((t) => (t.id === taskId ? (data as Task) : t)),
        selectedTask: state.selectedTask?.id === taskId ? (data as Task) : state.selectedTask,
      }));

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  deleteTask: async (taskId) => {
    try {
      const { error } = await supabase
        .from("tasks")
        .delete()
        .eq("id", taskId);

      if (error) throw error;

      set((state) => ({
        tasks: state.tasks.filter((t) => t.id !== taskId),
        selectedTask: state.selectedTask?.id === taskId ? null : state.selectedTask,
      }));

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // EXPLICIT OPERATION 1: Reorder tasks within the exact same column
  reorderWithinColumn: async (columnStatus: TaskStatus, orderedTaskIds: string[]) => {
    const originalTasks = [...get().tasks];

    // Optimistically update positions in local state
    const updatedTasks = originalTasks.map((task) => {
      if (task.status === columnStatus) {
        const newPos = orderedTaskIds.indexOf(task.id);
        if (newPos !== -1) {
          return { ...task, position: newPos };
        }
      }
      return task;
    });

    set({ tasks: updatedTasks });

    try {
      // Batch update positions in database
      const updates = orderedTaskIds.map((id, index) =>
        supabase.from("tasks").update({ position: index }).eq("id", id)
      );

      const results = await Promise.all(updates);
      const failed = results.find((r) => r.error);
      if (failed?.error) throw failed.error;

      return { success: true };
    } catch (err: any) {
      // Revert optimistic update on failure
      set({ tasks: originalTasks });
      return { success: false, error: err.message };
    }
  },

  // EXPLICIT OPERATION 2: Move task to a completely different column
  moveToDifferentColumn: async (taskId: string, targetStatus: TaskStatus, newPosition: number) => {
    const originalTasks = [...get().tasks];
    const targetTask = originalTasks.find((t) => t.id === taskId);

    if (!targetTask) return { success: false, error: "Task not found" };
    if (targetTask.status === targetStatus) {
      // Guard against invoking cross-column move for intra-column reordering
      return { success: false, error: "Source and target columns are identical; use reorderWithinColumn instead." };
    }

    // Optimistically compute new column arrangement
    const otherTasksInTarget = originalTasks
      .filter((t) => t.status === targetStatus && t.id !== taskId)
      .sort((a, b) => a.position - b.position);

    // Insert task at newPosition
    otherTasksInTarget.splice(newPosition, 0, { ...targetTask, status: targetStatus, position: newPosition });
    
    // Re-index target column
    const targetWithNewIndices = otherTasksInTarget.map((t, idx) => ({ ...t, position: idx }));

    // Re-index old column
    const oldColumnRemaining = originalTasks
      .filter((t) => t.status === targetTask.status && t.id !== taskId)
      .sort((a, b) => a.position - b.position)
      .map((t, idx) => ({ ...t, position: idx }));

    const unaffectedTasks = originalTasks.filter(
      (t) => t.status !== targetStatus && t.status !== targetTask.status
    );

    const mergedTasks = [...unaffectedTasks, ...oldColumnRemaining, ...targetWithNewIndices];
    set({ tasks: mergedTasks });

    try {
      // Update target task in database
      const { error: moveError } = await supabase
        .from("tasks")
        .update({
          status: targetStatus,
          position: newPosition,
          updated_at: new Date().toISOString(),
        })
        .eq("id", taskId);

      if (moveError) throw moveError;

      // Update remaining affected positions
      const dbUpdates = targetWithNewIndices.map((t) =>
        supabase.from("tasks").update({ position: t.position }).eq("id", t.id)
      );
      await Promise.all(dbUpdates);

      return { success: true };
    } catch (err: any) {
      set({ tasks: originalTasks });
      return { success: false, error: err.message };
    }
  },

  selectTask: (task) => set({ selectedTask: task }),

  createProject: async (teamId, name, status = 'active', clientName) => {
    try {
      const { data, error } = await supabase
        .from("projects")
        .insert({
          team_id: teamId,
          name,
          status,
          client_name: clientName || null,
        })
        .select("*")
        .single();

      if (error) throw error;

      set((state) => ({ projects: [...state.projects, data as Project] }));
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  updateProjectStatus: async (projectId, status) => {
    try {
      const { data, error } = await supabase
        .from("projects")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", projectId)
        .select("*")
        .single();

      if (error) throw error;

      set((state) => ({
        projects: state.projects.map((p) => (p.id === projectId ? (data as Project) : p)),
      }));

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  handleRealtimeTaskChange: (payload) => {
    const { eventType, new: newRecord, old: oldRecord } = payload;
    set((state) => {
      if (eventType === "INSERT") {
        if (state.tasks.some((t) => t.id === newRecord.id)) return state;
        return { tasks: [...state.tasks, newRecord] };
      }
      if (eventType === "UPDATE") {
        return {
          tasks: state.tasks.map((t) => (t.id === newRecord.id ? { ...t, ...newRecord } : t)),
          selectedTask: state.selectedTask?.id === newRecord.id ? { ...state.selectedTask, ...newRecord } : state.selectedTask,
        };
      }
      if (eventType === "DELETE") {
        return {
          tasks: state.tasks.filter((t) => t.id !== oldRecord.id),
          selectedTask: state.selectedTask?.id === oldRecord.id ? null : state.selectedTask,
        };
      }
      return state;
    });
  },
}));
