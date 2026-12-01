// src/components/analytics/FocusTimerComponent.tsx
"use client";

import React, { useState } from "react";
import { useAnalyticsStore } from "@/stores/analyticsStore";
import { useTaskStore } from "@/stores/taskStore";
import { useAuthStore } from "@/stores/authStore";
import { formatDuration } from "@/lib/utils";
import { Play, Pause, Square, Timer, CheckCircle } from "lucide-react";

export function FocusTimerComponent() {
  const { timer, startTimer, pauseTimer, resumeTimer, stopAndSaveTimer } = useAnalyticsStore();
  const { tasks } = useTaskStore();
  const { user } = useAuthStore();
  const [selectedTaskId, setSelectedTaskId] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);

  // Incomplete tasks available for focus
  const myTasks = tasks.filter((t) => t.status !== "done");

  const handleStart = () => {
    const task = myTasks.find((t) => t.id === selectedTaskId);
    startTimer(selectedTaskId || null, task ? task.title : null);
  };

  const handleStop = async () => {
    if (!user) return;
    setIsSaving(true);
    await stopAndSaveTimer(user.id);
    setIsSaving(false);
  };

  return (
    <div className="bg-surface border border-border rounded-lg p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Timer className="w-4 h-4 text-brand-teal" />
            Deep Work Focus Timer
          </h3>
          <p className="text-xs text-muted-foreground">Track focus sessions automatically tied to tasks</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-6 bg-surface-subtle border border-border/80 rounded-lg p-5">
        {/* Left: Task selector */}
        <div className="w-full sm:max-w-xs space-y-2">
          <label className="block text-xs font-medium text-muted-foreground">
            Tie Session to Task
          </label>
          <select
            value={selectedTaskId || timer.taskId || ""}
            disabled={timer.isRunning}
            onChange={(e) => setSelectedTaskId(e.target.value)}
            className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal disabled:opacity-60"
          >
            <option value="">General Focus (No specific task)</option>
            {myTasks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
          {timer.taskTitle && (
            <p className="text-[11px] text-brand-teal font-medium truncate">
              Currently tracking: {timer.taskTitle}
            </p>
          )}
        </div>

        {/* Center: Large Display */}
        <div className="text-center">
          <div className="text-3xl sm:text-4xl font-mono font-bold tracking-tight text-foreground">
            {formatDuration(timer.elapsedSeconds)}
          </div>
          <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono">
            {timer.isRunning ? "Session Active" : timer.elapsedSeconds > 0 ? "Paused" : "Ready"}
          </span>
        </div>

        {/* Right: Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {!timer.isRunning && timer.elapsedSeconds === 0 ? (
            <button
              onClick={handleStart}
              className="flex items-center gap-2 bg-brand-teal hover:bg-brand-teal-muted text-black font-medium text-xs px-4 py-2.5 rounded transition-colors"
            >
              <Play className="w-3.5 h-3.5" /> Start Focus
            </button>
          ) : timer.isRunning ? (
            <button
              onClick={pauseTimer}
              className="flex items-center gap-2 bg-brand-amber/20 hover:bg-brand-amber/30 text-brand-amber border border-brand-amber/40 font-medium text-xs px-4 py-2.5 rounded transition-colors"
            >
              <Pause className="w-3.5 h-3.5" /> Pause
            </button>
          ) : (
            <button
              onClick={resumeTimer}
              className="flex items-center gap-2 bg-brand-teal hover:bg-brand-teal-muted text-black font-medium text-xs px-4 py-2.5 rounded transition-colors"
            >
              <Play className="w-3.5 h-3.5" /> Resume
            </button>
          )}

          {timer.elapsedSeconds > 0 && (
            <button
              onClick={handleStop}
              disabled={isSaving}
              className="flex items-center gap-2 bg-surface-elevated hover:bg-surface-hover border border-border text-red-400 font-medium text-xs px-4 py-2.5 rounded transition-colors disabled:opacity-50"
            >
              <Square className="w-3.5 h-3.5" /> {isSaving ? "Saving..." : "Stop & Log"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
