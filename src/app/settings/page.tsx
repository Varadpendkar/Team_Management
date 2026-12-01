// src/app/settings/page.tsx
"use client";

import React, { useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { TeamMembersTable } from "@/components/settings/TeamMembersTable";
import { InviteMemberModal } from "@/components/settings/InviteMemberModal";
import { useAuthStore } from "@/stores/authStore";
import { Users, UserPlus, Shield, Key } from "lucide-react";

export default function SettingsPage() {
  const { currentTeam, membership } = useAuthStore();
  const [isInviteOpen, setIsInviteOpen] = useState(false);

  const isAdmin = membership?.role === "admin";

  return (
    <AppShell>
      <div className="space-y-6 max-w-5xl mx-auto">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
          <div>
            <h1 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Users className="w-5 h-5 text-brand-teal" />
              Workspace Roles & Permissions
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Manage teammate invitations, role-based database security, and workspace settings
            </p>
          </div>

          {isAdmin && (
            <button
              onClick={() => setIsInviteOpen(true)}
              className="flex items-center gap-1.5 bg-brand-teal hover:bg-brand-teal-muted text-black font-medium text-xs py-2 px-3.5 rounded transition-colors"
            >
              <UserPlus className="w-4 h-4" /> Invite Teammate
            </button>
          )}
        </div>

        {/* Workspace Summary Card */}
        <div className="bg-surface border border-border rounded-lg p-5">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] text-muted-foreground uppercase font-mono tracking-wider">
                Workspace Name
              </span>
              <h2 className="text-base font-semibold text-foreground mt-0.5">
                {currentTeam?.name || "BrandPulse Core"}
              </h2>
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
              <Shield className="w-4 h-4 text-brand-teal" />
              <span>RLS Enforced at Database Level</span>
            </div>
          </div>
        </div>

        {/* Members Table */}
        <TeamMembersTable />

        {/* Invite Modal */}
        <InviteMemberModal
          isOpen={isInviteOpen}
          onClose={() => setIsInviteOpen(false)}
        />
      </div>
    </AppShell>
  );
}
