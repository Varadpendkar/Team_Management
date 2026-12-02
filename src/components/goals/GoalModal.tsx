// src/components/goals/GoalModal.tsx
"use client";

import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import { Modal } from "@/components/common/Modal";
import { useGoalStore } from "@/stores/goalStore";
import { useAuthStore } from "@/stores/authStore";
import { Goal } from "@/lib/types/database";

interface GoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialGoal?: Goal | null;
}

export function GoalModal({ isOpen, onClose, initialGoal }: GoalModalProps) {
  const { goals, createGoal, updateGoal } = useGoalStore();
  const { currentTeam, teamMembers } = useAuthStore();

  const [title, setTitle] = useState("");
  const [ownerId, setOwnerId] = useState<string>("");
  const [parentGoalId, setParentGoalId] = useState<string>("");
  const [targetDate, setTargetDate] = useState("");
  const [progress, setProgress] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setErrorMsg(null);
    if (initialGoal) {
      setTitle(initialGoal.title);
      setOwnerId(initialGoal.owner_id || "");
      setParentGoalId(initialGoal.parent_goal_id || "");
      setTargetDate(initialGoal.target_date || "");
      setProgress(initialGoal.progress || 0);
    } else {
      setTitle("");
      setOwnerId("");
      setParentGoalId("");
      setTargetDate("");
      setProgress(0);
    }
  }, [initialGoal, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentTeam || !title.trim()) return;

    setIsSubmitting(true);
    setErrorMsg(null);

    let res;
    if (initialGoal && initialGoal.id) {
      res = await updateGoal(initialGoal.id, {
        title: title.trim(),
        owner_id: ownerId || null,
        parent_goal_id: parentGoalId || null,
        target_date: targetDate || null,
        progress: Number(progress),
      });
    } else {
      res = await createGoal({
        team_id: currentTeam.id,
        title: title.trim(),
        owner_id: ownerId || null,
        parent_goal_id: parentGoalId || null,
        target_date: targetDate || null,
        progress: Number(progress),
      });
    }

    setIsSubmitting(false);
    if (!res.success) {
      const msg = res.error || "Failed to save goal";
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }
    toast.success(initialGoal && initialGoal.id ? "Goal updated" : "Goal created");
    onClose();
  };

  // Filter possible parent goals (exclude self if editing)
  const availableParentGoals = goals.filter((g) => !initialGoal || g.id !== initialGoal.id);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialGoal ? "Edit Goal / OKR" : "Create New Goal / OKR"}
      description="Define high-level objectives and strategic milestones for your team"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-2.5 bg-red-950/40 border border-red-800/60 rounded text-xs text-red-200">
            {errorMsg}
          </div>
        )}
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Goal Title *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Expand Client Retainers to $50k MRR"
            className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Parent Goal (Milestone of)
            </label>
            <select
              value={parentGoalId}
              onChange={(e) => setParentGoalId(e.target.value)}
              className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal"
            >
              <option value="">None (Top-Level Goal)</option>
              {availableParentGoals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Owner
            </label>
            <select
              value={ownerId}
              onChange={(e) => setOwnerId(e.target.value)}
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
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Target Completion Date
            </label>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Progress: {progress}%
            </label>
            <input
              type="range"
              min={0}
              max={100}
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="w-full accent-brand-teal mt-2"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded text-xs text-muted-foreground hover:bg-surface-elevated"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-4 py-1.5 rounded text-xs bg-brand-teal hover:bg-brand-teal-muted text-black font-medium disabled:opacity-50"
          >
            {isSubmitting ? "Saving..." : initialGoal ? "Save Changes" : "Create Goal"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
