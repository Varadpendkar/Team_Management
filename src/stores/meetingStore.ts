// src/stores/meetingStore.ts
import { create } from "zustand";
import { supabase } from "@/lib/supabase/client";
import { Meeting, ActionItem, MeetingBlock } from "@/lib/types/database";

interface MeetingState {
  meetings: Meeting[];
  actionItems: ActionItem[];
  selectedMeetingId: string | null;
  isLoading: boolean;
  error: string | null;

  fetchMeetings: (teamId: string) => Promise<void>;
  createMeeting: (teamId: string, title: string, attendees?: string[]) => Promise<{ success: boolean; data?: Meeting; error?: string }>;
  updateMeetingNotes: (meetingId: string, notes: MeetingBlock[]) => Promise<{ success: boolean; error?: string }>;
  addActionItem: (meetingId: string, description: string) => Promise<{ success: boolean; error?: string }>;
  toggleActionItemStatus: (actionItemId: string, status: 'pending' | 'completed') => Promise<{ success: boolean; error?: string }>;
  assignActionItemToTask: (actionItemId: string, projectId: string, assigneeId?: string | null) => Promise<{ success: boolean; error?: string }>;
  setSelectedMeetingId: (id: string | null) => void;
}

export const useMeetingStore = create<MeetingState>((set, get) => ({
  meetings: [],
  actionItems: [],
  selectedMeetingId: null,
  isLoading: false,
  error: null,

  fetchMeetings: async (teamId: string) => {
    try {
      set({ isLoading: true, error: null });

      const { data: meetings, error: mError } = await supabase
        .from("meetings")
        .select("*")
        .eq("team_id", teamId)
        .order("date", { ascending: false });

      if (mError) throw mError;

      const meetingIds = (meetings || []).map((m) => m.id);

      let actionItems: ActionItem[] = [];
      if (meetingIds.length > 0) {
        const { data: items, error: iError } = await supabase
          .from("action_items")
          .select("*")
          .in("meeting_id", meetingIds)
          .order("created_at", { ascending: true });

        if (!iError && items) {
          actionItems = items;
        }
      }

      set({
        meetings: meetings || [],
        actionItems,
        selectedMeetingId: get().selectedMeetingId || (meetings && meetings.length > 0 ? meetings[0].id : null),
        isLoading: false,
      });
    } catch (err: any) {
      console.error("fetchMeetings error:", err);
      set({ isLoading: false, error: err.message });
    }
  },

  createMeeting: async (teamId, title, attendees = []) => {
    try {
      const defaultNotes: MeetingBlock[] = [
        { id: "1", type: "heading", content: "Agenda & Objectives" },
        { id: "2", type: "text", content: "Outline the key topics discussed in this session." },
        { id: "3", type: "heading", content: "Key Decisions" },
        { id: "4", type: "bullet", content: "Agreed roadmap priorities for this sprint." },
      ];

      const { data, error } = await supabase
        .from("meetings")
        .insert({
          team_id: teamId,
          title,
          attendees,
          notes: defaultNotes,
        })
        .select("*")
        .single();

      if (error) throw error;

      set((state) => ({
        meetings: [data as Meeting, ...state.meetings],
        selectedMeetingId: data.id,
      }));

      return { success: true, data: data as Meeting };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  updateMeetingNotes: async (meetingId, notes) => {
    try {
      const { error } = await supabase
        .from("meetings")
        .update({
          notes,
          updated_at: new Date().toISOString(),
        })
        .eq("id", meetingId);

      if (error) throw error;

      set((state) => ({
        meetings: state.meetings.map((m) => (m.id === meetingId ? { ...m, notes } : m)),
      }));

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  addActionItem: async (meetingId, description) => {
    try {
      const { data, error } = await supabase
        .from("action_items")
        .insert({
          meeting_id: meetingId,
          description,
          status: "pending",
        })
        .select("*")
        .single();

      if (error) throw error;

      set((state) => ({
        actionItems: [...state.actionItems, data as ActionItem],
      }));

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  toggleActionItemStatus: async (actionItemId, status) => {
    try {
      const { error } = await supabase
        .from("action_items")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", actionItemId);

      if (error) throw error;

      set((state) => ({
        actionItems: state.actionItems.map((item) =>
          item.id === actionItemId ? { ...item, status } : item
        ),
      }));

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  assignActionItemToTask: async (actionItemId, projectId, assigneeId) => {
    try {
      const item = get().actionItems.find((i) => i.id === actionItemId);
      if (!item) return { success: false, error: "Action item not found" };

      // 1. Create row in tasks
      const { data: task, error: taskError } = await supabase
        .from("tasks")
        .insert({
          project_id: projectId,
          title: item.description,
          description: `Generated from meeting action item.`,
          assignee_id: assigneeId || null,
          status: "todo",
          position: 0,
        })
        .select("*")
        .single();

      if (taskError) throw taskError;

      // 2. Link in action_items
      const { error: linkError } = await supabase
        .from("action_items")
        .update({
          task_id: task.id,
          updated_at: new Date().toISOString(),
        })
        .eq("id", actionItemId);

      if (linkError) throw linkError;

      set((state) => ({
        actionItems: state.actionItems.map((ai) =>
          ai.id === actionItemId ? { ...ai, task_id: task.id } : ai
        ),
      }));

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  setSelectedMeetingId: (id) => set({ selectedMeetingId: id }),
}));
