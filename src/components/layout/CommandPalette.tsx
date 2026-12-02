// src/components/layout/CommandPalette.tsx
"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  LayoutDashboard,
  CheckSquare,
  Target,
  Network,
  Calendar,
  BarChart3,
  Activity,
  Users,
  Plus,
  Search,
  FileText,
} from "lucide-react";
import { useTaskStore } from "@/stores/taskStore";
import { useGoalStore } from "@/stores/goalStore";
import { useResourceStore } from "@/stores/resourceStore";
import { useAuthStore } from "@/stores/authStore";
import { CreateTaskModal } from "@/components/tasks/CreateTaskModal";
import { GoalModal } from "@/components/goals/GoalModal";

export function CommandPalette() {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [quickTaskOpen, setQuickTaskOpen] = useState(false);
  const [quickGoalOpen, setQuickGoalOpen] = useState(false);

  const { tasks } = useTaskStore();
  const { goals } = useGoalStore();
  const { resources } = useResourceStore();
  const { membership } = useAuthStore();

  const canEdit = membership?.role === "admin" || membership?.role === "member";

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape" && open) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [open]);

  // Listen for custom open-command-palette event from Header button
  useEffect(() => {
    const handleOpen = () => setOpen(true);
    window.addEventListener("open-command-palette", handleOpen);
    return () => window.removeEventListener("open-command-palette", handleOpen);
  }, []);

  const navigate = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  // Flatten goals + sub_goals for search
  const flatGoals = goals.flatMap((g) => [g, ...(g.sub_goals || [])]);

  const duration = prefersReducedMotion ? 0 : 0.14;

  return (
    <>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration, ease: "easeOut" }}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
              onClick={() => setOpen(false)}
            />

            <motion.div
              initial={
                prefersReducedMotion
                  ? { opacity: 1, scale: 1 }
                  : { opacity: 0, scale: 0.96 }
              }
              animate={{ opacity: 1, scale: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0, scale: 1 }
                  : { opacity: 0, scale: 0.96 }
              }
              transition={{ duration, ease: "easeOut" }}
              className="relative z-10 w-full max-w-lg bg-surface border border-border rounded-lg shadow-2xl overflow-hidden"
            >
              <Command className="bg-surface text-foreground">
                <div className="flex items-center border-b border-border px-3">
                  <Search className="w-4 h-4 text-muted-foreground mr-2 shrink-0" />
                  <Command.Input
                    autoFocus
                    placeholder="Type a command or search tasks, goals, resources..."
                    className="w-full bg-transparent py-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
                  />
                  <kbd className="text-[10px] font-mono text-muted-foreground bg-surface-elevated border border-border px-1.5 py-0.5 rounded">
                    ESC
                  </kbd>
                </div>

                <Command.List className="max-h-80 overflow-y-auto p-2 space-y-2">
                  <Command.Empty className="py-8 text-center text-xs text-muted-foreground">
                    No matching commands or items found.
                  </Command.Empty>

                  {canEdit && (
                    <Command.Group
                      heading="Quick Actions"
                      className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground px-2 py-1"
                    >
                      <Command.Item
                        onSelect={() => {
                          setOpen(false);
                          setQuickTaskOpen(true);
                        }}
                        className="flex items-center gap-2.5 px-2.5 py-2 rounded text-xs text-foreground cursor-pointer aria-selected:bg-surface-elevated aria-selected:text-brand-teal motion-fast"
                      >
                        <Plus className="w-3.5 h-3.5 text-brand-teal" />
                        <span>Quick Create Task</span>
                      </Command.Item>
                      <Command.Item
                        onSelect={() => {
                          setOpen(false);
                          setQuickGoalOpen(true);
                        }}
                        className="flex items-center gap-2.5 px-2.5 py-2 rounded text-xs text-foreground cursor-pointer aria-selected:bg-surface-elevated aria-selected:text-brand-teal motion-fast"
                      >
                        <Plus className="w-3.5 h-3.5 text-brand-violet" />
                        <span>Quick Create Goal / OKR</span>
                      </Command.Item>
                    </Command.Group>
                  )}

                  <Command.Group
                    heading="Navigation"
                    className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground px-2 py-1"
                  >
                    {[
                      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
                      { href: "/tasks", label: "Tasks & Kanban", icon: CheckSquare },
                      { href: "/goals", label: "Goals & OKRs", icon: Target },
                      { href: "/resources", label: "Resources & Knowledge Graph", icon: Network },
                      { href: "/meetings", label: "Meetings & Notes", icon: Calendar },
                      { href: "/analytics", label: "Workload & Focus Analytics", icon: BarChart3 },
                      { href: "/activity", label: "Activity Feed", icon: Activity },
                      { href: "/settings", label: "Team & Roles", icon: Users },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <Command.Item
                          key={item.href}
                          value={`nav ${item.label}`}
                          onSelect={() => navigate(item.href)}
                          className="flex items-center gap-2.5 px-2.5 py-2 rounded text-xs text-foreground cursor-pointer aria-selected:bg-surface-elevated aria-selected:text-brand-teal motion-fast"
                        >
                          <Icon className="w-3.5 h-3.5 text-muted-foreground" />
                          <span>{item.label}</span>
                        </Command.Item>
                      );
                    })}
                  </Command.Group>

                  {tasks.length > 0 && (
                    <Command.Group
                      heading="Tasks"
                      className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground px-2 py-1"
                    >
                      {tasks.slice(0, 12).map((task) => (
                        <Command.Item
                          key={task.id}
                          value={`task ${task.title}`}
                          onSelect={() => navigate("/tasks")}
                          className="flex items-center justify-between gap-2 px-2.5 py-2 rounded text-xs text-foreground cursor-pointer aria-selected:bg-surface-elevated aria-selected:text-brand-teal motion-fast"
                        >
                          <span className="flex items-center gap-2 truncate">
                            <CheckSquare className="w-3.5 h-3.5 text-brand-teal shrink-0" />
                            <span className="truncate">{task.title}</span>
                          </span>
                          <span className="text-[10px] font-mono text-muted-foreground capitalize shrink-0">
                            {task.status.replace("_", " ")}
                          </span>
                        </Command.Item>
                      ))}
                    </Command.Group>
                  )}

                  {flatGoals.length > 0 && (
                    <Command.Group
                      heading="Goals & OKRs"
                      className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground px-2 py-1"
                    >
                      {flatGoals.slice(0, 10).map((goal) => (
                        <Command.Item
                          key={goal.id}
                          value={`goal ${goal.title}`}
                          onSelect={() => navigate("/goals")}
                          className="flex items-center justify-between gap-2 px-2.5 py-2 rounded text-xs text-foreground cursor-pointer aria-selected:bg-surface-elevated aria-selected:text-brand-teal motion-fast"
                        >
                          <span className="flex items-center gap-2 truncate">
                            <Target className="w-3.5 h-3.5 text-brand-violet shrink-0" />
                            <span className="truncate">{goal.title}</span>
                          </span>
                          <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                            {goal.progress}%
                          </span>
                        </Command.Item>
                      ))}
                    </Command.Group>
                  )}

                  {resources.length > 0 && (
                    <Command.Group
                      heading="Resources"
                      className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground px-2 py-1"
                    >
                      {resources.slice(0, 10).map((res) => (
                        <Command.Item
                          key={res.id}
                          value={`resource ${res.title}`}
                          onSelect={() => navigate("/resources")}
                          className="flex items-center justify-between gap-2 px-2.5 py-2 rounded text-xs text-foreground cursor-pointer aria-selected:bg-surface-elevated aria-selected:text-brand-teal motion-fast"
                        >
                          <span className="flex items-center gap-2 truncate">
                            <FileText className="w-3.5 h-3.5 text-brand-amber shrink-0" />
                            <span className="truncate">{res.title}</span>
                          </span>
                          <span className="text-[10px] font-mono text-muted-foreground capitalize shrink-0">
                            {res.type}
                          </span>
                        </Command.Item>
                      ))}
                    </Command.Group>
                  )}
                </Command.List>
              </Command>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Quick Create Modals triggered from Command Palette */}
      <CreateTaskModal
        isOpen={quickTaskOpen}
        onClose={() => setQuickTaskOpen(false)}
      />
      <GoalModal
        isOpen={quickGoalOpen}
        onClose={() => setQuickGoalOpen(false)}
      />
    </>
  );
}
