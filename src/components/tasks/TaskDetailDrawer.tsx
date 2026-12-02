// src/components/tasks/TaskDetailDrawer.tsx
"use client";

import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import { Task, TaskStatus } from "@/lib/types/database";
import { Tooltip } from "@/components/common/Tooltip";
import { useTaskStore } from "@/stores/taskStore";
import { useGoalStore } from "@/stores/goalStore";
import { useAuthStore } from "@/stores/authStore";
import { useAnalyticsStore } from "@/stores/analyticsStore";
import { X, Trash2, Play, Calendar, User, CheckCircle2, Clock, Target } from "lucide-react";

interface TaskDetailDrawerProps {
  task: Task | null;
  onClose: () => void;
}

export function TaskDetailDrawer({ task, onClose }: TaskDetailDrawerProps) {
  const { updateTask, deleteTask } = useTaskStore();
  const { goals } = useGoalStore();
  const { teamMembers, membership } = useAuthStore();
  const { startTimer } = useAnalyticsStore();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [expectedOutcome, setExpectedOutcome] = useState("");
  const [feedbackCriteria, setFeedbackCriteria] = useState("");
  const [status, setStatus] = useState<TaskStatus>("todo");
  const [assigneeId, setAssigneeId] = useState<string>("");
  const [goalId, setGoalId] = useState<string>("");
  const [deadline, setDeadline] = useState("");
  const [actualHours, setActualHours] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description || "");
      setExpectedOutcome(task.expected_outcome || "");
      setFeedbackCriteria(task.feedback_criteria || "");
      setStatus(task.status);
      setAssigneeId(task.assignee_id || "");
      setGoalId(task.goal_id || "");
      setDeadline(task.deadline || "");
      setActualHours(task.actual_hours || 0);
    }
  }, [task]);

  if (!task) return null;

  const canEdit = membership?.role === "admin" || membership?.role === "member";

  const handleSave = async () => {
    if (!canEdit) return;
    setIsSaving(true);
    const res = await updateTask(task.id, {
      title,
      description,
      expected_outcome: expectedOutcome,
      feedback_criteria: feedbackCriteria,
      status,
      assignee_id: assigneeId || null,
      goal_id: goalId || null,
      deadline: deadline || null,
      actual_hours: Number(actualHours),
    });
    setIsSaving(false);
    if (!res.success) {
      toast.error(res.error || "Failed to update task");
      return;
    }
    toast.success("Task updated");
  };

  const handleDelete = async () => {
    if (confirm("Are you sure you want to delete this task?")) {
      const res = await deleteTask(task.id);
      if (!res.success) {
        toast.error(res.error || "Failed to delete task");
        return;
      }
      toast.success("Task deleted");
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-surface border-l border-border h-full flex flex-col p-6 z-10 overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-border mb-5">
          <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
            <span>{task.project?.name || "Task"}</span>
            <span>/</span>
            <span className="capitalize">{status.replace("_", " ")}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => startTimer(task.id, task.title)}
              title="Start focus timer"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-brand-teal-surface text-brand-teal-text border border-brand-teal/30 text-xs font-medium hover:bg-brand-teal/20 transition-colors"
            >
              <Play className="w-3 h-3" /> Focus
            </button>
            {canEdit && (
              <button
                onClick={handleDelete}
                title="Delete task"
                className="p-1.5 text-muted-foreground hover:text-red-400 rounded hover:bg-surface-elevated transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 text-muted-foreground hover:text-foreground rounded hover:bg-surface-elevated transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Form Body */}
        <div className="space-y-4 flex-1">
          {/* Title */}
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Title
            </label>
            <input
              type="text"
              value={title}
              disabled={!canEdit}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-sm text-foreground focus:outline-none focus:border-brand-teal"
            />
          </div>

          {/* Status & Assignee Row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Status
              </label>
              <select
                value={status}
                disabled={!canEdit}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="review">Review</option>
                <option value="done">Done</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
                <User className="w-3 h-3" /> Assignee
              </label>
              <select
                value={assigneeId}
                disabled={!canEdit}
                onChange={(e) => setAssigneeId(e.target.value)}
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

          {/* Linked Goal */}
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
              <Target className="w-3 h-3" /> Linked Goal / OKR
            </label>
            <select
              value={goalId}
              disabled={!canEdit}
              onChange={(e) => setGoalId(e.target.value)}
              className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal"
            >
              <option value="">No linked goal</option>
              {goals.map((g) => (
                <React.Fragment key={g.id}>
                  <option value={g.id}>{g.title}</option>
                  {(g.sub_goals || []).map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      &nbsp;&nbsp;↳ {sub.title}
                    </option>
                  ))}
                </React.Fragment>
              ))}
            </select>
          </div>

          {/* Deadline & Actual Hours */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Deadline
              </label>
              <input
                type="date"
                value={deadline}
                disabled={!canEdit}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
                <Clock className="w-3 h-3" /> Actual Hours Spent
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={actualHours}
                disabled={!canEdit}
                onChange={(e) => setActualHours(Number(e.target.value))}
                className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Description & Context
            </label>
            <textarea
              rows={3}
              value={description}
              disabled={!canEdit}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What needs to be accomplished?"
              className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal"
            />
          </div>

          {/* Expected Outcome */}
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Expected Outcome
            </label>
            <textarea
              rows={2}
              value={expectedOutcome}
              disabled={!canEdit}
              onChange={(e) => setExpectedOutcome(e.target.value)}
              placeholder="Specific deliverables or definition of done"
              className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal"
            />
          </div>

          {/* Feedback Criteria */}
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Feedback Criteria
            </label>
            <textarea
              rows={2}
              value={feedbackCriteria}
              disabled={!canEdit}
              onChange={(e) => setFeedbackCriteria(e.target.value)}
              placeholder="How the reviewer evaluates success"
              className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal"
            />
          </div>
        </div>

        {/* Footer Actions */}
        {canEdit && (
          <div className="pt-4 border-t border-border mt-4 flex justify-end gap-2">
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded text-xs text-muted-foreground hover:bg-surface-elevated"
            >
              Close
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="px-4 py-1.5 rounded text-xs bg-brand-teal hover:bg-brand-teal-muted text-black font-medium disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
