// src/components/dashboard/ProjectPipeline.tsx
"use client";

import React, { useState } from "react";
import { useTaskStore } from "@/stores/taskStore";
import { useAuthStore } from "@/stores/authStore";
import { Project, ProjectStatus } from "@/lib/types/database";
import { Plus, ArrowRight, ArrowLeft, FolderKanban } from "lucide-react";
import { Modal } from "@/components/common/Modal";

const STAGES: { id: ProjectStatus; label: string; color: string }[] = [
  { id: "lead", label: "Lead", color: "border-muted-foreground/30" },
  { id: "proposal", label: "Proposal", color: "border-brand-amber/40" },
  { id: "active", label: "Active", color: "border-brand-teal/40" },
  { id: "delivered", label: "Delivered", color: "border-brand-violet/40" },
];

export function ProjectPipeline() {
  const { projects, tasks, updateProjectStatus, createProject } = useTaskStore();
  const { currentTeam, membership } = useAuthStore();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [newClientName, setNewClientName] = useState("");
  const [newStage, setNewStage] = useState<ProjectStatus>("active");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canEdit = membership?.role === "admin" || membership?.role === "member";

  const handleMoveStage = async (project: Project, direction: "prev" | "next") => {
    if (!canEdit) return;
    const currentIndex = STAGES.findIndex((s) => s.id === project.status);
    const targetIndex = direction === "next" ? currentIndex + 1 : currentIndex - 1;
    if (targetIndex >= 0 && targetIndex < STAGES.length) {
      await updateProjectStatus(project.id, STAGES[targetIndex].id);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentTeam || !newProjectName.trim()) return;
    setIsSubmitting(true);
    await createProject(currentTeam.id, newProjectName.trim(), newStage, newClientName.trim());
    setNewProjectName("");
    setNewClientName("");
    setIsAddOpen(false);
    setIsSubmitting(false);
  };

  return (
    <div className="bg-surface border border-border rounded-lg p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Project Pipeline</h2>
          <p className="text-xs text-muted-foreground">Client engagements moving across horizontal delivery stages</p>
        </div>
        {canEdit && (
          <button
            onClick={() => setIsAddOpen(true)}
            className="flex items-center gap-1.5 bg-surface-elevated hover:bg-surface-hover border border-border text-foreground text-xs font-medium py-1.5 px-3 rounded transition-colors"
          >
            <Plus className="w-3.5 h-3.5 text-brand-teal" />
            New Project
          </button>
        )}
      </div>

      {/* Horizontal Pipeline Stages */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {STAGES.map((stage, stageIdx) => {
          const stageProjects = projects.filter((p) => p.status === stage.id);

          return (
            <div
              key={stage.id}
              className={`bg-surface-subtle border ${stage.color} rounded p-3 flex flex-col min-h-[160px]`}
            >
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-border/60">
                <span className="text-xs font-medium text-foreground">{stage.label}</span>
                <span className="text-[10px] bg-surface-elevated px-1.5 py-0.5 rounded text-muted-foreground font-mono">
                  {stageProjects.length}
                </span>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto max-h-[300px]">
                {stageProjects.length === 0 ? (
                  <div className="h-20 flex items-center justify-center text-[11px] text-muted-foreground/50 border border-dashed border-border/50 rounded">
                    No projects
                  </div>
                ) : (
                  stageProjects.map((project) => {
                    const projectTasks = tasks.filter((t) => t.project_id === project.id);
                    const completedTasks = projectTasks.filter((t) => t.status === "done").length;

                    return (
                      <div
                        key={project.id}
                        className="bg-surface-elevated border border-border rounded p-2.5 hover:border-border-strong transition-all group"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-foreground truncate">{project.name}</p>
                            {project.client_name && (
                              <p className="text-[10px] text-muted-foreground truncate">
                                Client: {project.client_name}
                              </p>
                            )}
                          </div>
                          <FolderKanban className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
                        </div>

                        <div className="mt-3 pt-2 border-t border-border/40 flex items-center justify-between text-[10px] text-muted-foreground">
                          <span>{projectTasks.length > 0 ? `${completedTasks}/${projectTasks.length} tasks` : "0 tasks"}</span>

                          {canEdit && (
                            <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100">
                              {stageIdx > 0 && (
                                <button
                                  onClick={() => handleMoveStage(project, "prev")}
                                  title="Move to previous stage"
                                  className="p-1 hover:bg-surface rounded text-muted-foreground hover:text-foreground"
                                >
                                  <ArrowLeft className="w-2.5 h-2.5" />
                                </button>
                              )}
                              {stageIdx < STAGES.length - 1 && (
                                <button
                                  onClick={() => handleMoveStage(project, "next")}
                                  title="Move to next stage"
                                  className="p-1 hover:bg-surface rounded text-muted-foreground hover:text-brand-teal"
                                >
                                  <ArrowRight className="w-2.5 h-2.5" />
                                </button>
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
