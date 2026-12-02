// src/components/dashboard/ProjectPipeline.tsx
"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { Plus, ArrowRight, ArrowLeft, FolderKanban } from "lucide-react";
import { useTaskStore } from "@/stores/taskStore";
import { useAuthStore } from "@/stores/authStore";
import { Project, ProjectStatus } from "@/lib/types/database";
import { Modal } from "@/components/common/Modal";
import { Skeleton } from "@/components/common/Skeleton";
import { CountUp } from "@/components/common/CountUp";
import { Tooltip } from "@/components/common/Tooltip";

const STAGES: { id: ProjectStatus; label: string; color: string }[] = [
  { id: "lead", label: "Lead", color: "border-muted-foreground/30" },
  { id: "proposal", label: "Proposal", color: "border-brand-amber/40" },
  { id: "active", label: "Active", color: "border-brand-teal/40" },
  { id: "delivered", label: "Delivered", color: "border-brand-violet/40" },
];

export function ProjectPipeline() {
  const { projects, tasks, isLoading, updateProjectStatus, createProject } =
    useTaskStore();
  const { currentTeam, membership } = useAuthStore();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [newClientName, setNewClientName] = useState("");
  const [newStage, setNewStage] = useState<ProjectStatus>("active");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canEdit =
    membership?.role === "admin" || membership?.role === "member";

  const handleMoveStage = async (
    project: Project,
    direction: "prev" | "next"
  ) => {
    if (!canEdit) return;
    const currentIndex = STAGES.findIndex((s) => s.id === project.status);
    const targetIndex =
      direction === "next" ? currentIndex + 1 : currentIndex - 1;
    if (targetIndex >= 0 && targetIndex < STAGES.length) {
      const nextStage = STAGES[targetIndex];
      const res = await updateProjectStatus(project.id, nextStage.id);
      if (!res.success) {
        toast.error(res.error || "Failed to update project stage");
      } else {
        toast.success(`Moved "${project.name}" to ${nextStage.label}`);
      }
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentTeam || !newProjectName.trim()) return;
    setIsSubmitting(true);
    const res = await createProject(
      currentTeam.id,
      newProjectName.trim(),
      newStage,
      newClientName.trim()
    );
    setIsSubmitting(false);
    if (!res.success) {
      toast.error(res.error || "Failed to create project");
      return;
    }
    toast.success("Project created");
    setNewProjectName("");
    setNewClientName("");
    setIsAddOpen(false);
  };

  return (
    <div className="bg-surface border border-border rounded-lg p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-sm font-semibold text-foreground">
            Project Pipeline
          </h2>
          <p className="text-[11px] text-muted-foreground/80">
            Client engagements moving across horizontal delivery stages
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="flex items-center gap-1.5 bg-surface-elevated hover:bg-surface-hover border border-border text-foreground text-xs font-medium py-1.5 px-3 rounded motion-fast"
          >
            <Plus className="w-3.5 h-3.5 text-brand-teal" />
            New Project
          </button>
        )}
      </div>

      {/* Horizontal Pipeline Stages */}
      {isLoading && projects.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {STAGES.map((stage, stageIdx) => {
            const stageProjects = projects.filter(
              (p) => p.status === stage.id
            );

            return (
              <div
                key={stage.id}
                className={`bg-surface-subtle border ${stage.color} rounded p-3 flex flex-col min-h-[160px]`}
              >
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-border/60">
                  <span className="text-xs font-medium text-foreground">
                    {stage.label}
                  </span>
                  <span className="text-[10px] bg-surface-elevated px-1.5 py-0.5 rounded text-muted-foreground/80 font-mono">
                    <CountUp value={stageProjects.length} />
                  </span>
                </div>

                <div className="flex-1 space-y-2 overflow-y-auto max-h-[300px]">
                  {stageProjects.length === 0 ? (
                    <div className="h-20 flex items-center justify-center text-[11px] text-muted-foreground/50 border border-dashed border-border/50 rounded">
                      No projects
                    </div>
                  ) : (
                    stageProjects.map((project) => {
                      const projectTasks = tasks.filter(
                        (t) => t.project_id === project.id
                      );
                      const completedTasks = projectTasks.filter(
                        (t) => t.status === "done"
                      ).length;

                      return (
                        <div
                          key={project.id}
                          className="bg-surface-elevated border border-border rounded p-2.5 hover:border-border-strong motion-fast group"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[13px] font-semibold text-foreground truncate">
                                {project.name}
                              </p>
                              {project.client_name && (
                                <p className="text-[10px] text-muted-foreground/75 truncate">
                                  Client: {project.client_name}
                                </p>
                              )}
                            </div>
                            <FolderKanban className="w-3.5 h-3.5 text-muted-foreground/70 shrink-0 mt-0.5" />
                          </div>

                          <div className="mt-2.5 pt-2 border-t border-border/40 flex items-center justify-between text-[10px] text-muted-foreground/80 font-mono">
                            <span>
                              {projectTasks.length > 0
                                ? `${completedTasks}/${projectTasks.length} tasks`
                                : "0 tasks"}
                            </span>

                            {canEdit && (
                              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 motion-fast">
                                {stageIdx > 0 && (
                                  <Tooltip label="Move to previous stage">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleMoveStage(project, "prev")
                                      }
                                      aria-label="Move to previous stage"
                                      className="min-w-[28px] min-h-[28px] flex items-center justify-center hover:bg-surface rounded text-muted-foreground hover:text-foreground motion-fast focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-teal"
                                    >
                                      <ArrowLeft className="w-3 h-3" />
                                    </button>
                                  </Tooltip>
                                )}
                                {stageIdx < STAGES.length - 1 && (
                                  <Tooltip label="Move to next stage">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleMoveStage(project, "next")
                                      }
                                      aria-label="Move to next stage"
                                      className="min-w-[28px] min-h-[28px] flex items-center justify-center hover:bg-surface rounded text-muted-foreground hover:text-brand-teal motion-fast focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-teal"
                                    >
                                      <ArrowRight className="w-3 h-3" />
                                    </button>
                                  </Tooltip>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Project Modal */}
      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Create New Project"
        description="Add a client or internal project to your pipeline"
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Project Name *
            </label>
            <input
              type="text"
              required
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="e.g. Q4 Brand Refresh"
              className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Client / Stakeholder
            </label>
            <input
              type="text"
              value={newClientName}
              onChange={(e) => setNewClientName(e.target.value)}
              placeholder="e.g. Acme Corp"
              className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Initial Stage
            </label>
            <select
              value={newStage}
              onChange={(e) => setNewStage(e.target.value as ProjectStatus)}
              className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal"
            >
              {STAGES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsAddOpen(false)}
              className="px-3 py-1.5 rounded text-xs text-muted-foreground hover:bg-surface-elevated"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-1.5 rounded text-xs bg-brand-teal hover:bg-brand-teal-muted text-black font-medium disabled:opacity-50"
            >
              {isSubmitting ? "Creating..." : "Create Project"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
