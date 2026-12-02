// src/components/dashboard/OnboardingChecklist.tsx
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, ArrowRight, X, Sparkles } from "lucide-react";
import { useAuthStore } from "@/stores/authStore";
import { useGoalStore } from "@/stores/goalStore";
import { useTaskStore } from "@/stores/taskStore";
import { Tooltip } from "@/components/common/Tooltip";

export function OnboardingChecklist() {
  const { user, teamMembers } = useAuthStore();
  const { goals } = useGoalStore();
  const { tasks } = useTaskStore();
  const [dismissed, setDismissed] = useState<boolean>(true);

  const storageKey = user?.id
    ? `brandpulse_onboarding_dismissed_${user.id}`
    : null;

  useEffect(() => {
    if (!storageKey || typeof window === "undefined") return;
    const saved = window.localStorage.getItem(storageKey);
    setDismissed(saved === "true");
  }, [storageKey]);

  const items = [
    {
      id: "goal",
      label: "Create your first goal",
      done: goals.length > 0,
      href: "/goals",
    },
    {
      id: "task",
      label: "Add a task",
      done: tasks.length > 0,
      href: "/tasks",
    },
    {
      id: "invite",
      label: "Invite a teammate",
      done: teamMembers.length > 1,
      href: "/settings",
    },
  ];

  const completedCount = items.filter((i) => i.done).length;
  const allDone = completedCount === items.length;

  useEffect(() => {
    if (allDone && storageKey && typeof window !== "undefined") {
      window.localStorage.setItem(storageKey, "true");
    }
  }, [allDone, storageKey]);

  const handleDismiss = () => {
    setDismissed(true);
    if (storageKey && typeof window !== "undefined") {
      window.localStorage.setItem(storageKey, "true");
    }
  };

  if (dismissed || allDone) return null;

  return (
    <div className="bg-surface border border-brand-teal/30 rounded-lg p-5">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded bg-brand-teal-surface border border-brand-teal/30 flex items-center justify-center text-brand-teal shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Get started with BrandPulse
            </h2>
            <p className="text-xs text-muted-foreground">
              {completedCount} of {items.length} setup steps complete
            </p>
          </div>
        </div>

        <Tooltip label="Dismiss checklist">
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss onboarding checklist"
            className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-surface-elevated motion-fast focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-teal"
          >
            <X className="w-4 h-4" />
          </button>
        </Tooltip>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {items.map((item) => (
          <Link
            key={item.id}
            href={item.href}
            className={`flex items-center justify-between gap-2.5 p-3 rounded border motion-fast ${
              item.done
                ? "bg-brand-teal-surface/30 border-brand-teal/30 text-foreground"
                : "bg-surface-elevated hover:bg-surface-hover border-border text-foreground"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border motion-fast ${
                  item.done
                    ? "bg-brand-teal border-brand-teal text-black"
                    : "border-border-strong bg-surface"
                }`}
              >
                {item.done && <Check className="w-3 h-3 stroke-[3]" />}
              </span>
              <span
                className={`text-xs font-medium truncate ${
                  item.done ? "line-through text-muted-foreground" : "text-foreground"
                }`}
              >
                {item.label}
              </span>
            </div>
            {!item.done && (
              <ArrowRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
