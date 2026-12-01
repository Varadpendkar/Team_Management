// src/components/goals/GoalTree.tsx
"use client";

import React, { useState } from "react";
import { Goal, TaskStatus } from "@/lib/types/database";
import { useGoalStore } from "@/stores/goalStore";
import { useTaskStore } from "@/stores/taskStore";
import { useAuthStore } from "@/stores/authStore";
import { Avatar } from "@/components/common/Avatar";
import { Badge } from "@/components/common/Badge";
import { formatDate } from "@/lib/utils";
import {
  ChevronRight,
  ChevronDown,
  Plus,
  Edit2,
  Trash2,
  Target,
  Calendar,
  CheckSquare,
} from "lucide-react";
import { GoalModal } from "./GoalModal";

const STATUS_BADGE_VARIANT: Record<TaskStatus, "default" | "teal" | "amber" | "violet"> = {
  todo: "default",
  in_progress: "teal",
  review: "amber",
  done: "violet",
};

export function GoalTree() {
  const { goals, deleteGoal } = useGoalStore();
  const { tasks } = useTaskStore();
  const { membership } = useAuthStore();
  const [expandedGoals, setExpandedGoals] = useState<Record<string, boolean>>({});
  const [expandedTasks, setExpandedTasks] = useState<Record<string, boolean>>({});
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [newSubGoalParent, setNewSubGoalParent] = useState<Goal | null>(null);

  const canEdit = membership?.role === "admin" || membership?.role === "member";

  const toggleExpand = (id: string) => {
    setExpandedGoals((prev) => ({ ...prev, [id]: !(prev[id] ?? true) }));
  };

  const toggleTasksExpand = (goalId: string) => {
    setExpandedTasks((prev) => ({ ...prev, [goalId]: !(prev[goalId] ?? true) }));
  };

  const renderLinkedTasks = (goalId: string, indentClass = "pl-4") => {
    const linkedTasks = tasks.filter((t) => t.goal_id === goalId);
    if (linkedTasks.length === 0) return null;

    const isTasksOpen = expandedTasks[goalId] ?? true;

    return (
      <div className={`${indentClass} py-2 border-t border-border/30 bg-surface/40`}>
        <button
          type="button"
          onClick={() => toggleTasksExpand(goalId)}
          className="flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground transition-colors mb-1.5"
        >
          {isTasksOpen ? (
            <ChevronDown className="w-3 h-3" />
          ) : (
            <ChevronRight className="w-3 h-3" />
          )}
          <CheckSquare className="w-3 h-3 text-brand-teal" />
          <span className="font-mono">
            {linkedTasks.length} linked {linkedTasks.length === 1 ? "task" : "tasks"}
          </span>
        </button>

        {isTasksOpen && (
          <div className="space-y-1 pl-4">
            {linkedTasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between gap-2 py-1 px-2 rounded bg-surface-elevated/50 border border-border/40 text-xs"
              >
                <span
                  className={`truncate ${
                    task.status === "done"
                      ? "line-through text-muted-foreground"
                      : "text-foreground"
                  }`}
                >
                  {task.title}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  {task.assignee && (
                    <Avatar
                      name={task.assignee.full_name || task.assignee.email}
                      src={task.assignee.avatar_url}
                      size="xs"
                    />
                  )}
                  <Badge
                    variant={STATUS_BADGE_VARIANT[task.status]}
                    size="sm"
                    className="capitalize font-mono"
                  >
                    {task.status.replace("_", " ")}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {goals.length === 0 ? (
        <div className="bg-surface border border-border rounded-lg p-10 text-center text-xs text-muted-foreground">
          No strategic goals created yet. Click &ldquo;New Goal&rdquo; to start tracking team OKRs.
        </div>
      ) : (
        goals.map((goal) => {
          const isExpanded = expandedGoals[goal.id] ?? true;
          const milestones = goal.sub_goals || [];
          const directTasks = tasks.filter((t) => t.goal_id === goal.id);
          const hasChildren = milestones.length > 0 || directTasks.length > 0;

          return (
            <div
              key={goal.id}
              className="bg-surface border border-border rounded-lg overflow-hidden transition-all"
            >
              {/* Root Goal Header */}
              <div className="p-4 flex items-center justify-between gap-3 bg-surface-elevated/40">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {hasChildren ? (
                    <button
                      onClick={() => toggleExpand(goal.id)}
                      className="text-muted-foreground hover:text-foreground p-0.5 rounded"
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </button>
                  ) : (
                    <Target className="w-4 h-4 text-brand-teal shrink-0" />
                  )}

                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-foreground truncate">
                      {goal.title}
                    </h3>
                    <div className="flex items-center gap-3 text-[10px] text-muted-foreground mt-0.5">
                      {goal.target_date && (
                        <span className="flex items-center gap-1 font-mono">
                          <Calendar className="w-3 h-3" /> Target: {formatDate(goal.target_date)}
                        </span>
                      )}
                      <span>{milestones.length} milestones</span>
                      {directTasks.length > 0 && <span>{directTasks.length} tasks</span>}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  {/* Progress Bar */}
                  <div className="w-32 sm:w-44 flex items-center gap-2">
                    <div className="flex-1 bg-surface-hover h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-brand-teal h-full rounded-full transition-all duration-300"
                        style={{ width: `${Math.min(100, Math.max(0, goal.progress))}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-mono font-medium text-foreground min-w-[32px] text-right">
                      {goal.progress}%
                    </span>
                  </div>

                  {goal.owner && (
                    <Avatar
                      name={goal.owner.full_name || goal.owner.email}
                      src={goal.owner.avatar_url}
                      size="sm"
                    />
                  )}

                  {canEdit && (
                    <div className="flex items-center gap-1 border-l border-border pl-2">
                      <button
                        onClick={() => setNewSubGoalParent(goal)}
                        title="Add Milestone"
                        className="p-1 text-muted-foreground hover:text-brand-teal rounded hover:bg-surface-elevated transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setEditingGoal(goal)}
                        title="Edit Goal"
                        className="p-1 text-muted-foreground hover:text-foreground rounded hover:bg-surface-elevated transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteGoal(goal.id)}
                        title="Delete Goal"
                        className="p-1 text-muted-foreground hover:text-red-400 rounded hover:bg-surface-elevated transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Linked Tasks under Root Goal */}
              {isExpanded && renderLinkedTasks(goal.id, "px-4")}

              {/* Milestones (Sub-Goals) Nested Tree */}
              {isExpanded && milestones.length > 0 && (
                <div className="px-4 py-2 bg-surface-subtle border-t border-border/50 divide-y divide-border/30">
                  {milestones.map((milestone) => (
                    <div key={milestone.id}>
                      <div className="py-2.5 pl-6 flex items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-brand-violet shrink-0" />
                          <span className="text-foreground font-medium truncate">
                            {milestone.title}
                          </span>
                          {milestone.target_date && (
                            <span className="text-[10px] text-muted-foreground font-mono">
                              ({formatDate(milestone.target_date)})
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="w-24 sm:w-32 flex items-center gap-2">
                            <div className="flex-1 bg-surface-hover h-1.5 rounded-full overflow-hidden">
                              <div
                                className="bg-brand-violet h-full rounded-full"
                                style={{
                                  width: `${Math.min(100, Math.max(0, milestone.progress))}%`,
                                }}
                              />
                            </div>
                            <span className="text-[10px] font-mono text-muted-foreground min-w-[28px] text-right">
                              {milestone.progress}%
                            </span>
                          </div>

                          {milestone.owner ? (
                            <Avatar
                              name={milestone.owner.full_name || milestone.owner.email}
                              src={milestone.owner.avatar_url}
                              size="xs"
                            />
                          ) : (
                            <div className="w-5 h-5 rounded-full border border-dashed border-border" />
                          )}

                          {canEdit && (
                            <div className="flex items-center gap-1 pl-1">
                              <button
                                onClick={() => setEditingGoal(milestone)}
                                className="p-1 text-muted-foreground hover:text-foreground rounded"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => deleteGoal(milestone.id)}
                                className="p-1 text-muted-foreground hover:text-red-400 rounded"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Linked Tasks under Milestone */}
                      {renderLinkedTasks(milestone.id, "pl-10 pr-2")}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })
      )}

      {/* Edit Modal */}
      {editingGoal && (
        <GoalModal
          isOpen={true}
          onClose={() => setEditingGoal(null)}
          initialGoal={editingGoal}
        />
      )}

      {/* Add Sub-Goal (Milestone) Modal */}
      {newSubGoalParent && (
        <GoalModal
          isOpen={true}
          onClose={() => setNewSubGoalParent(null)}
          initialGoal={{
            id: "",
            team_id: newSubGoalParent.team_id,
            title: "",
            owner_id: null,
            parent_goal_id: newSubGoalParent.id,
            target_date: null,
            progress: 0,
            created_at: "",
            updated_at: "",
          }}
        />
      )}
    </div>
  );
}
