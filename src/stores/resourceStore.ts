// src/stores/resourceStore.ts
import { create } from "zustand";
import { supabase } from "@/lib/supabase/client";
import { Resource, ResourceLink, ResourceType } from "@/lib/types/database";

interface ResourceState {
  resources: Resource[];
  resourceLinks: ResourceLink[];
  selectedTag: string | null;
  searchQuery: string;
  selectedResourceId: string | null;
  isLoading: boolean;
  error: string | null;

  fetchResources: (teamId: string) => Promise<void>;
  createResource: (
    teamId: string,
    data: { title: string; url?: string | null; content?: string; tags?: string[]; type?: ResourceType },
    linkedResourceIds?: string[]
  ) => Promise<{ success: boolean; error?: string }>;
  updateResource: (
    resourceId: string,
    data: Partial<Resource>,
    linkedResourceIds?: string[]
  ) => Promise<{ success: boolean; error?: string }>;
  deleteResource: (resourceId: string) => Promise<{ success: boolean; error?: string }>;
  setSelectedTag: (tag: string | null) => void;
  setSearchQuery: (query: string) => void;
  setSelectedResourceId: (id: string | null) => void;
}

export const useResourceStore = create<ResourceState>((set, get) => ({
  resources: [],
  resourceLinks: [],
  selectedTag: null,
  searchQuery: "",
  selectedResourceId: null,
  isLoading: false,
  error: null,

  fetchResources: async (teamId: string) => {
    try {
      set({ isLoading: true, error: null });

      // Fetch resources
      const { data: resources, error: resError } = await supabase
        .from("resources")
        .select("*")
        .eq("team_id", teamId)
        .order("created_at", { ascending: false });

      if (resError) throw resError;

      const resourceIds = (resources || []).map((r) => r.id);

      // Fetch links
      let resourceLinks: ResourceLink[] = [];
      if (resourceIds.length > 0) {
        const { data: links, error: linkError } = await supabase
          .from("resource_links")
          .select("*")
          .or(`resource_a_id.in.(${resourceIds.join(",")}),resource_b_id.in.(${resourceIds.join(",")})`);

        if (!linkError && links) {
          resourceLinks = links;
        }
      }

      set({
        resources: resources || [],
        resourceLinks,
        isLoading: false,
      });
    } catch (err: any) {
      console.error("fetchResources error:", err);
      set({ isLoading: false, error: err.message });
    }
  },

  createResource: async (teamId, data, linkedResourceIds = []) => {
    try {
      const { data: newRes, error } = await supabase
        .from("resources")
        .insert({
          team_id: teamId,
          title: data.title,
          url: data.url || null,
          content: data.content || "",
          tags: data.tags || [],
          type: data.type || "document",
        })
        .select("*")
        .single();

      if (error) throw error;

      // Add resource links if any
      if (linkedResourceIds.length > 0) {
        const linkInserts = linkedResourceIds.map((targetId) => ({
          resource_a_id: newRes.id,
          resource_b_id: targetId,
        }));
        await supabase.from("resource_links").insert(linkInserts);
      }

      await get().fetchResources(teamId);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  updateResource: async (resourceId, data, linkedResourceIds) => {
    try {
      const { data: updated, error } = await supabase
        .from("resources")
        .update({
          ...data,
          updated_at: new Date().toISOString(),
        })
        .eq("id", resourceId)
        .select("*")
        .single();

      if (error) throw error;

      if (linkedResourceIds !== undefined) {
        // Delete old links where resource_a_id = resourceId or resource_b_id = resourceId
        await supabase
          .from("resource_links")
          .delete()
          .or(`resource_a_id.eq.${resourceId},resource_b_id.eq.${resourceId}`);

        if (linkedResourceIds.length > 0) {
          const linkInserts = linkedResourceIds.map((targetId) => ({
            resource_a_id: resourceId,
            resource_b_id: targetId,
          }));
          await supabase.from("resource_links").insert(linkInserts);
        }
      }

      await get().fetchResources(updated.team_id);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  deleteResource: async (resourceId) => {
    try {
      const { data: res } = await supabase.from("resources").select("team_id").eq("id", resourceId).single();
      const { error } = await supabase.from("resources").delete().eq("id", resourceId);
      if (error) throw error;

      if (res?.team_id) {
        await get().fetchResources(res.team_id);
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  setSelectedTag: (tag) => set({ selectedTag: tag }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setSelectedResourceId: (id) => set({ selectedResourceId: id }),
}));
