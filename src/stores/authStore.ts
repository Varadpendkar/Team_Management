// src/stores/authStore.ts
import { create } from "zustand";
import { supabase } from "@/lib/supabase/client";
import { Profile, Team, TeamMember } from "@/lib/types/database";

interface AuthState {
  user: any | null;
  profile: Profile | null;
  currentTeam: Team | null;
  membership: TeamMember | null;
  teamMembers: TeamMember[];
  isLoading: boolean;
  isInitialized: boolean;
  isInitializing: boolean;
  error: string | null;

  initAuth: () => Promise<void>;
  _doInitAuth: () => Promise<void>;
  signOut: () => Promise<void>;
  revalidate: () => Promise<void>;
  inviteMember: (email: string, role: 'admin' | 'member' | 'client_viewer') => Promise<{ success: boolean; message?: string; error?: string }>;
  updateMemberRole: (memberId: string, role: 'admin' | 'member' | 'client_viewer') => Promise<{ success: boolean; error?: string }>;
  removeMember: (memberId: string) => Promise<{ success: boolean; error?: string }>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  profile: null,
  currentTeam: null,
  membership: null,
  teamMembers: [],
  isLoading: true,
  isInitialized: false,
  isInitializing: false,
  error: null,

  initAuth: async () => {
    if (get().isInitializing) return;
    set({ isInitializing: true, isLoading: true, error: null });
    try {
      await Promise.race([
        get()._doInitAuth(),
        new Promise((_, reject) =>
          setTimeout(
            () => reject(new Error("Auth timed out — check your network or Supabase connection")),
            8000
          )
        ),
      ]);
    } catch (err: any) {
      set({ isLoading: false, isInitialized: true, error: err.message });
    } finally {
      set({ isInitializing: false });
    }
  },

  _doInitAuth: async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        set({
          user: null,
          profile: null,
          currentTeam: null,
          membership: null,
          teamMembers: [],
          isLoading: false,
          isInitialized: true,
        });
        return;
      }

      const email = user.email || "";
      const fullName = user.user_metadata?.full_name || user.user_metadata?.name || email.split("@")[0];
      const avatarUrl = user.user_metadata?.avatar_url || user.user_metadata?.picture || null;

      const profileObj: Profile = {
        id: user.id,
        email,
        full_name: fullName,
        avatar_url: avatarUrl,
        created_at: user.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      set({ user, profile: profileObj });

      // Try fetching profile from DB
      try {
        await supabase.from("profiles").upsert(profileObj);
      } catch (e) {
        // Ignore if schema not present yet
      }

      // Try fetching user's team membership from DB
      let teamObj: Team | null = null;
      let memberObj: TeamMember | null = null;
      let allMembers: TeamMember[] = [];

      try {
        const { data: userMembership } = await supabase
          .from("team_members")
          .select("*, teams(*)")
          .eq("user_id", user.id)
          .eq("status", "active")
          .order("created_at", { ascending: true })
          .limit(1)
          .maybeSingle();

        if (userMembership) {
          teamObj = (userMembership as any).teams as Team;
          memberObj = userMembership;

          const { data: members } = await supabase
            .from("team_members")
            .select("*, profile:profiles(*)")
            .eq("team_id", userMembership.team_id)
            .order("created_at", { ascending: true });

          if (members) allMembers = members as TeamMember[];
        }
      } catch (err) {
        console.warn("DB team query failed, falling back to instant workspace:", err);
      }

      // If no membership found in DB yet, create or provide default workspace
      if (!teamObj || !memberObj) {
        try {
          // Check if any team exists
          const { data: existingTeams } = await supabase.from("teams").select("*").limit(1);
          if (existingTeams && existingTeams.length > 0) {
            teamObj = existingTeams[0];
          } else {
            const { data: newTeam } = await supabase
              .from("teams")
              .insert({ name: "BrandPulse Core" })
              .select()
              .single();
            if (newTeam) teamObj = newTeam;
          }

          if (teamObj) {
            const { data: newMember } = await supabase
              .from("team_members")
              .upsert({
                team_id: teamObj.id,
                user_id: user.id,
                email,
                role: "admin",
                status: "active",
              })
              .select("*, teams(*)")
              .single();

            if (newMember) memberObj = newMember;
          }
        } catch (dbErr) {
          console.warn("Could not insert team member to DB:", dbErr);
        }
      }

      // Fallback workspace guarantee so user is never blocked
      if (!teamObj) {
        teamObj = {
          id: "00000000-0000-0000-0000-000000000001",
          name: "BrandPulse Core",
          created_at: new Date().toISOString(),
        };
      }

      if (!memberObj) {
        memberObj = {
          id: "00000000-0000-0000-0000-000000000001",
          team_id: teamObj.id,
          user_id: user.id,
          email,
          role: "admin",
          status: "active",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          profile: profileObj,
        };
      }

      if (allMembers.length === 0) {
        allMembers = [memberObj];
      }

      set({
        user,
        profile: profileObj,
        currentTeam: teamObj,
        membership: memberObj,
        teamMembers: allMembers,
        isLoading: false,
        isInitialized: true,
      });
    } catch (err: any) {
      console.error("Auth init error:", err);
      set({ isLoading: false, isInitialized: true, error: err.message });
    }
  },

  revalidate: async () => {
    await get().initAuth();
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({
      user: null,
      profile: null,
      currentTeam: null,
      membership: null,
      teamMembers: [],
      error: null,
    });
  },

  inviteMember: async (email, role) => {
    const { currentTeam } = get();
    if (!currentTeam) return { success: false, error: "No active team" };

    try {
      const { data, error } = await supabase.rpc("invite_teammate", {
        p_team_id: currentTeam.id,
        p_email: email,
        p_role: role,
      });

      if (error) throw error;
      if (data && !data.success) {
        return { success: false, error: data.error };
      }

      await get().revalidate();
      return { success: true, message: data?.message || "Invitation sent successfully" };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  updateMemberRole: async (memberId, role) => {
    try {
      const { error } = await supabase
        .from("team_members")
        .update({ role, updated_at: new Date().toISOString() })
        .eq("id", memberId);

      if (error) throw error;
      await get().revalidate();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  removeMember: async (memberId) => {
    try {
      const { error } = await supabase
        .from("team_members")
        .delete()
        .eq("id", memberId);

      if (error) throw error;
      await get().revalidate();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },
}));
