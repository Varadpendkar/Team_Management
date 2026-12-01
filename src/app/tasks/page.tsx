// src/app/tasks/page.tsx
"use client";

import React, { useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { KanbanBoard } from "@/components/tasks/KanbanBoard";
import { CreateTaskModal } from "@/components/tasks/CreateTaskModal";
import { useAuthStore } from "@/stores/authStore";
import { Plus, CheckSquare } from "lucide-react";

export default function TasksPage() {
  const { membership } = useAuthStore();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const canEdit = membership?.role === "admin" || membership?.role === "member";

  return (
    <AppShell>
      <div className="space-y-5 h-full flex flex-col max-w-7xl mx-auto">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border shrink-0">
          <div>
            <h1 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <CheckSquare className="w-5 h-5 text-brand-teal" />
              Tasks & Kanban Board
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Strictly validated column moves, expected outcomes, and realtime sync across all connected clients
            </p>
          </div>

          {canEdit && (
            <button
              onClick={() => setIsCreateOpen(true)}
              className="flex items-center gap-1.5 bg-brand-teal hover:bg-brand-teal-muted text-black font-medium text-xs py-2 px-3.5 rounded transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Task
            </button>
          )}
        </div>

        {/* Board Component */}
        <div className="flex-1 min-h-0">
          <KanbanBoard />
        </div>

        {/* Create Task Modal */}
        {isCreateOpen && (
          <CreateTaskModal
            isOpen={true}
            onClose={() => setIsCreateOpen(false)}
          />
        )}
      </div>
    </AppShell>
  );
}
