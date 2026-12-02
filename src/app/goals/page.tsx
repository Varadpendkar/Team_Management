// src/app/goals/page.tsx
"use client";

import React, { useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { GoalTree } from "@/components/goals/GoalTree";
import { GoalModal } from "@/components/goals/GoalModal";
import { useAuthStore } from "@/stores/authStore";
import { Plus, Target } from "lucide-react";

export default function GoalsPage() {
  const { membership } = useAuthStore();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const canEdit = membership?.role === "admin" || membership?.role === "member";

  return (
    <AppShell>
      <div className="space-y-6 max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
          <div>
            <h1 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Target className="w-5 h-5 text-brand-teal" />
              Strategic Goals & OKRs
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Team objectives broken into milestones with owners and live progress tracking
            </p>
          </div>

          {canEdit && (
            <button
              onClick={() => setIsAddOpen(true)}
              className="flex items-center gap-1.5 bg-brand-teal hover:bg-brand-teal-muted text-black font-medium text-xs py-2 px-3.5 rounded transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Goal
            </button>
          )}
        </div>

        {/* Goal Tree */}
        <GoalTree onCreateFirstGoal={() => setIsAddOpen(true)} />

        {/* Add Goal Modal */}
        <GoalModal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} />
      </div>
    </AppShell>
  );
}
