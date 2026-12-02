// src/app/meetings/page.tsx
"use client";

import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { MeetingBlockEditor } from "@/components/meetings/MeetingBlockEditor";
import { ActionItemsList } from "@/components/meetings/ActionItemsList";
import { EmptyState } from "@/components/common/EmptyState";
import { useMeetingStore } from "@/stores/meetingStore";
import { useAuthStore } from "@/stores/authStore";
import { formatDate } from "@/lib/utils";
import { Calendar, Plus, Users, Clock } from "lucide-react";
import { Modal } from "@/components/common/Modal";

export default function MeetingsPage() {
  const { meetings, selectedMeetingId, setSelectedMeetingId, createMeeting, fetchMeetings } = useMeetingStore();
  const { currentTeam, membership } = useAuthStore();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [meetingTitle, setMeetingTitle] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canEdit = membership?.role === "admin" || membership?.role === "member";

  useEffect(() => {
    if (currentTeam?.id) {
      fetchMeetings(currentTeam.id);
    }
  }, [currentTeam?.id, fetchMeetings]);

  const selectedMeeting = meetings.find((m) => m.id === selectedMeetingId) || meetings[0] || null;

  const handleCreateMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentTeam || !meetingTitle.trim()) return;

    setIsSubmitting(true);
    const res = await createMeeting(currentTeam.id, meetingTitle.trim());
    setIsSubmitting(false);
    if (!res.success) {
      toast.error(res.error || "Failed to create meeting");
      return;
    }
    toast.success("Meeting created");
    setMeetingTitle("");
    setIsCreateOpen(false);
  };

  return (
    <AppShell>
      <div className="space-y-5 h-full flex flex-col max-w-7xl mx-auto">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border shrink-0">
          <div>
            <h1 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Calendar className="w-5 h-5 text-brand-teal" />
              Meetings & Decisions Log
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Structured meeting blocks and actionable decisions linked directly to the task pipeline
            </p>
          </div>

          {canEdit && (
            <button
              onClick={() => setIsCreateOpen(true)}
              className="flex items-center gap-1.5 bg-brand-teal hover:bg-brand-teal-muted text-black font-medium text-xs py-2 px-3.5 rounded transition-colors"
            >
              <Plus className="w-4 h-4" /> New Meeting
            </button>
          )}
        </div>

        {/* 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-0">
          {/* Left: Meeting sessions list */}
          <div className="lg:col-span-4 bg-surface border border-border rounded-lg p-3 flex flex-col overflow-hidden">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-2 py-1 mb-2">
              Past & Upcoming Syncs ({meetings.length})
            </h3>

            <div className="flex-1 space-y-1.5 overflow-y-auto">
              {meetings.length === 0 ? (
                <EmptyState
                  compact
                  icon={Calendar}
                  title="No meetings recorded"
                  description="Capture team sync agendas, decision blocks, and action items."
                  actionLabel={canEdit ? "Schedule first meeting" : undefined}
                  onAction={canEdit ? () => setIsCreateOpen(true) : undefined}
                />
              ) : (
                meetings.map((m) => {
                  const isSelected = selectedMeeting?.id === m.id;

                  return (
                    <button
                      key={m.id}
                      onClick={() => setSelectedMeetingId(m.id)}
                      className={`w-full text-left p-3 rounded-lg border motion-fast ${
                        isSelected
                          ? "bg-surface-elevated border-brand-teal text-foreground"
                          : "bg-surface-subtle border-border/60 hover:bg-surface-elevated/60 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <h4 className="text-xs font-medium text-foreground truncate mb-1">
                        {m.title}
                      </h4>
                      <div className="flex items-center justify-between text-[10px] text-muted-foreground font-mono">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {formatDate(m.date)}
                        </span>
                        <span>{m.notes?.length || 0} blocks</span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Meeting Block Editor & Action Items */}
          <div className="lg:col-span-8 flex flex-col gap-4 overflow-y-auto">
            {selectedMeeting ? (
              <>
                <div className="min-h-[380px]">
                  <MeetingBlockEditor meeting={selectedMeeting} />
                </div>
                <div className="min-h-[260px]">
                  <ActionItemsList meetingId={selectedMeeting.id} />
                </div>
              </>
            ) : (
              <div className="h-full bg-surface border border-border rounded-lg flex items-center justify-center text-xs text-muted-foreground">
                Select or create a meeting to view notes and action items.
              </div>
            )}
          </div>
        </div>

        {/* Create Meeting Modal */}
        <Modal
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
          title="Schedule / Record Meeting"
          description="Create a meeting minutes entry for agenda, notes, and decisions"
        >
          <form onSubmit={handleCreateMeeting} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                Meeting Title *
              </label>
              <input
                type="text"
                required
                value={meetingTitle}
                onChange={(e) => setMeetingTitle(e.target.value)}
                placeholder="e.g. Weekly Strategy Sync or Client Kickoff"
                className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="px-3 py-1.5 rounded text-xs text-muted-foreground hover:bg-surface-elevated"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-1.5 rounded text-xs bg-brand-teal hover:bg-brand-teal-muted text-black font-medium disabled:opacity-50"
              >
                {isSubmitting ? "Creating..." : "Create Meeting"}
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </AppShell>
  );
}
