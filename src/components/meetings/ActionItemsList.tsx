// src/components/meetings/ActionItemsList.tsx
"use client";

import React, { useState } from "react";
import { ActionItem } from "@/lib/types/database";
import { useMeetingStore } from "@/stores/meetingStore";
import { useTaskStore } from "@/stores/taskStore";
import { useAuthStore } from "@/stores/authStore";
import { Modal } from "@/components/common/Modal";
import { Plus, CheckSquare, ArrowRight, CheckCircle2 } from "lucide-react";

interface ActionItemsListProps {
  meetingId: string;
}

export function ActionItemsList({ meetingId }: ActionItemsListProps) {
  const { actionItems, addActionItem, toggleActionItemStatus, assignActionItemToTask } = useMeetingStore();
  const { projects } = useTaskStore();
  const { teamMembers, membership } = useAuthStore();

  const [newDesc, setNewDesc] = useState("");
  const [assigningItem, setAssigningItem] = useState<ActionItem | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [selectedAssigneeId, setSelectedAssigneeId] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canEdit = membership?.role === "admin" || membership?.role === "member";
  const meetingItems = actionItems.filter((i) => i.meeting_id === meetingId);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDesc.trim()) return;
    await addActionItem(meetingId, newDesc.trim());
    setNewDesc("");
  };

  const handleOpenAssignModal = (item: ActionItem) => {
    setAssigningItem(item);
    if (projects.length > 0) {
      setSelectedProjectId(projects[0].id);
    }
  };

  const handleConfirmAssignToTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigningItem || !selectedProjectId) return;

    setIsSubmitting(true);
    await assignActionItemToTask(assigningItem.id, selectedProjectId, selectedAssigneeId || null);
    setIsSubmitting(false);
    setAssigningItem(null);
  };

  return (
    <div className="bg-surface border border-border rounded-lg p-5 flex flex-col h-full">
      <div className="flex items-center justify-between pb-3 mb-4 border-b border-border">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Action Items Checklist</h3>
          <p className="text-[11px] text-muted-foreground">Extracted decisions converted to trackable tasks</p>
        </div>
        <span className="text-[10px] bg-surface-elevated px-2 py-0.5 rounded text-muted-foreground font-mono">
          {meetingItems.filter((i) => i.status === "completed").length}/{meetingItems.length} completed
        </span>
      </div>

      {/* Add new action item form */}
      {canEdit && (
        <form onSubmit={handleAdd} className="flex gap-2 mb-4">
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Add new action item / decision..."
            className="flex-1 bg-surface-elevated border border-border rounded px-3 py-1.5 text-xs text-foreground focus:outline-none focus:border-brand-teal"
          />
          <button
            type="submit"
            className="flex items-center gap-1 bg-brand-teal hover:bg-brand-teal-muted text-black font-medium text-xs px-3 py-1.5 rounded transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </form>
      )}

      {/* Checklist items */}
      <div className="space-y-2 flex-1 overflow-y-auto">
        {meetingItems.length === 0 ? (
          <div className="text-center py-8 text-xs text-muted-foreground/60">
            No action items logged for this meeting yet.
          </div>
        ) : (
          meetingItems.map((item) => {
            const isCompleted = item.status === "completed";

            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 p-2.5 bg-surface-elevated/50 hover:bg-surface-elevated border border-border rounded transition-colors group"
              >
                <label className="flex items-center gap-2.5 min-w-0 cursor-pointer flex-1">
                  <input
                    type="checkbox"
                    checked={isCompleted}
                    disabled={!canEdit}
                    onChange={(e) =>
                      toggleActionItemStatus(
                        item.id,
                        e.target.checked ? "completed" : "pending"
                      )
                    }
                    className="accent-brand-teal rounded w-3.5 h-3.5"
                  />
                  <span
                    className={`text-xs truncate ${
                      isCompleted ? "line-through text-muted-foreground" : "text-foreground"
                    }`}
                  >
                    {item.description}
                  </span>
                </label>

                {/* Task conversion status or Assign button */}
                <div className="shrink-0 flex items-center gap-2">
                  {item.task_id ? (
                    <span className="flex items-center gap-1 text-[10px] text-brand-teal font-mono bg-brand-teal-surface/50 border border-brand-teal/30 px-2 py-0.5 rounded">
                      <CheckCircle2 className="w-3 h-3" /> Assigned to Task
                    </span>
                  ) : (
                    canEdit && (
                      <button
                        onClick={() => handleOpenAssignModal(item)}
                        className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-brand-teal hover:bg-surface border border-border/80 px-2 py-0.5 rounded transition-colors"
                      >
                        <CheckSquare className="w-3 h-3" /> Assign to Task
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Convert Action Item to Task Modal */}
      {assigningItem && (
        <Modal
          isOpen={true}
          onClose={() => setAssigningItem(null)}
          title="Convert Action Item to Task"
          description="Creates an actionable task row in the team Kanban board"
        >
          <form onSubmit={handleConfirmAssignToTask} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                Action Item
              </label>
              <p className="text-xs text-foreground bg-surface-elevated border border-border rounded p-2.5">
                {assigningItem.description}
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                Target Project *
              </label>
              <select
                required
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} {p.client_name ? `(${p.client_name})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                Assignee
              </label>
              <select
                value={selectedAssigneeId}
                onChange={(e) => setSelectedAssigneeId(e.target.value)}
                className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal"
              >
                <option value="">Unassigned</option>
                {teamMembers
                  .filter((m) => m.status === "active" && m.user_id)
                  .map((m) => (
                    <option key={m.user_id} value={m.user_id!}>
                      {m.profile?.full_name || m.email}
                    </option>
                  ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAssigningItem(null)}
                className="px-3 py-1.5 rounded text-xs text-muted-foreground hover:bg-surface-elevated"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-1.5 rounded text-xs bg-brand-teal hover:bg-brand-teal-muted text-black font-medium disabled:opacity-50"
              >
                {isSubmitting ? "Creating..." : "Create Task & Link"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
