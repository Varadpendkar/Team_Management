// src/components/tasks/CreateTaskModal.tsx
"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { Modal } from "@/components/common/Modal";
import { useTaskStore } from "@/stores/taskStore";
import { useGoalStore } from "@/stores/goalStore";
import { useAuthStore } from "@/stores/authStore";
import { TaskStatus } from "@/lib/types/database";

interface CreateTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultStatus?: TaskStatus;
}

export function CreateTaskModal({ isOpen, onClose, defaultStatus = "todo" }: CreateTaskModalProps) {
  const { projects, createTask } = useTaskStore();
  const { goals } = useGoalStore();
  const { teamMembers } = useAuthStore();

  const [projectId, setProjectId] = useState<string>("");
  const [goalId, setGoalId] = useState<string>("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [expectedOutcome, setExpectedOutcome] = useState("");
  const [feedbackCriteria, setFeedbackCriteria] = useState("");
  const [assigneeId, setAssigneeId] = useState<string>("");
  const [deadline, setDeadline] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Default project selection
  React.useEffect(() => {
    if (projects.length > 0 && !projectId) {
      setProjectId(projects[0].id);
    }
  }, [projects, projectId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !title.trim()) return;

    setIsSubmitting(true);
    const res = await createTask({
      project_id: projectId,
      goal_id: goalId || null,
      title: title.trim(),
      description,
      expected_outcome: expectedOutcome,
      feedback_criteria: feedbackCriteria,
      assignee_id: assigneeId || null,
      status: defaultStatus,
      deadline: deadline || null,
      actual_hours: 0,
    });

    setIsSubmitting(false);
    if (!res.success) {
      toast.error(res.error || "Failed to create task");
      return;
    }

    toast.success("Task created");
    setGoalId("");
    setTitle("");
    setDescription("");
    setExpectedOutcome("");
    setFeedbackCriteria("");
    setDeadline("");
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create New Task"
      description="Add a task with clear outcomes and feedback criteria"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Project *
            </label>
            <select
              required
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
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
              Goal (Optional)
            </label>
            <select
              value={goalId}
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
        </div>

        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Task Title *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Conduct user persona interviews"
            className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Assignee
            </label>
            <select
              value={assigneeId}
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

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Deadline
            </label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Expected Outcome
          </label>
          <textarea
            rows={2}
            value={expectedOutcome}
            onChange={(e) => setExpectedOutcome(e.target.value)}
            placeholder="What exact deliverables should be produced?"
            className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Feedback Criteria
          </label>
          <textarea
            rows={2}
            value={feedbackCriteria}
            onChange={(e) => setFeedbackCriteria(e.target.value)}
            placeholder="How will this task be reviewed for approval?"
            className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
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
            {isSubmitting ? "Creating..." : "Create Task"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
