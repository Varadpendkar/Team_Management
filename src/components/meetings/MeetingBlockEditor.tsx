// src/components/meetings/MeetingBlockEditor.tsx
"use client";

import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import { Meeting, MeetingBlock } from "@/lib/types/database";
import { Tooltip } from "@/components/common/Tooltip";
import { useMeetingStore } from "@/stores/meetingStore";
import { useAuthStore } from "@/stores/authStore";
import { Plus, Trash2, ArrowUp, ArrowDown, Type, Heading, List } from "lucide-react";

interface MeetingBlockEditorProps {
  meeting: Meeting;
}

export function MeetingBlockEditor({ meeting }: MeetingBlockEditorProps) {
  const { updateMeetingNotes } = useMeetingStore();
  const { membership } = useAuthStore();
  const [blocks, setBlocks] = useState<MeetingBlock[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setBlocks(meeting.notes || []);
  }, [meeting]);

  const canEdit = membership?.role === "admin" || membership?.role === "member";

  const handleBlockChange = (id: string, content: string) => {
    if (!canEdit) return;
    setBlocks((prev) =>
      prev.map((b) => (b.id === id ? { ...b, content } : b))
    );
  };

  const handleAddBlock = (type: "text" | "bullet" | "heading") => {
    if (!canEdit) return;
    const newBlock: MeetingBlock = {
      id: Date.now().toString(),
      type,
      content: "",
    };
    setBlocks((prev) => [...prev, newBlock]);
  };

  const handleDeleteBlock = (id: string) => {
    if (!canEdit) return;
    setBlocks((prev) => prev.filter((b) => b.id !== id));
  };

  const handleMoveBlock = (index: number, direction: "up" | "down") => {
    if (!canEdit) return;
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= blocks.length) return;

    const updated = [...blocks];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, moved);
    setBlocks(updated);
  };

  const handleSaveNotes = async () => {
    if (!canEdit) return;
    setIsSaving(true);
    const res = await updateMeetingNotes(meeting.id, blocks);
    setIsSaving(false);
    if (!res.success) {
      toast.error(res.error || "Failed to save meeting notes");
    } else {
      toast.success("Meeting notes saved");
    }
  };

  return (
    <div className="bg-surface border border-border rounded-lg p-5 flex flex-col h-full">
      {/* Editor Header */}
      <div className="flex items-center justify-between pb-3 mb-4 border-b border-border">
        <div>
          <h3 className="text-sm font-semibold text-foreground">{meeting.title}</h3>
          <p className="text-[11px] text-muted-foreground">Block-based notes & decision minutes</p>
        </div>

        {canEdit && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleAddBlock("heading")}
              className="flex items-center gap-1 text-[11px] bg-surface-elevated hover:bg-surface-hover border border-border px-2 py-1 rounded text-muted-foreground hover:text-foreground"
              title="Add Heading block"
            >
              <Heading className="w-3 h-3" /> Heading
            </button>
            <button
              onClick={() => handleAddBlock("text")}
              className="flex items-center gap-1 text-[11px] bg-surface-elevated hover:bg-surface-hover border border-border px-2 py-1 rounded text-muted-foreground hover:text-foreground"
              title="Add Paragraph text"
            >
              <Type className="w-3 h-3" /> Text
            </button>
            <button
              onClick={() => handleAddBlock("bullet")}
              className="flex items-center gap-1 text-[11px] bg-surface-elevated hover:bg-surface-hover border border-border px-2 py-1 rounded text-muted-foreground hover:text-foreground"
              title="Add Bullet point"
            >
              <List className="w-3 h-3" /> Bullet
            </button>

            <button
              onClick={handleSaveNotes}
              disabled={isSaving}
              className="ml-2 text-xs bg-brand-teal hover:bg-brand-teal-muted text-black font-medium px-3 py-1 rounded transition-colors disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save Notes"}
            </button>
          </div>
        )}
      </div>

      {/* Blocks Container */}
      <div className="space-y-3 flex-1 overflow-y-auto">
        {blocks.length === 0 ? (
          <div className="text-center py-12 text-xs text-muted-foreground/60">
            No notes written yet. Click above to add a Heading, Text, or Bullet block.
          </div>
        ) : (
          blocks.map((block, index) => (
            <div
              key={block.id}
              className="flex items-start gap-2 group p-1.5 rounded hover:bg-surface-elevated/40 transition-colors"
            >
              {/* Type indicator or bullet icon */}
              <div className="pt-2 text-muted-foreground shrink-0 w-5 flex justify-center">
                {block.type === "heading" && <span className="text-[10px] font-mono text-brand-teal font-bold">H</span>}
                {block.type === "bullet" && <span className="w-1.5 h-1.5 rounded-full bg-brand-violet mt-1" />}
                {block.type === "text" && <span className="text-[9px] font-mono text-muted-foreground/60">¶</span>}
              </div>

              {/* Block Input */}
              <div className="flex-1 min-w-0">
                {block.type === "heading" ? (
                  <input
                    type="text"
                    value={block.content}
                    disabled={!canEdit}
                    onChange={(e) => handleBlockChange(block.id, e.target.value)}
                    placeholder="Section Heading..."
                    className="w-full bg-transparent border-b border-transparent focus:border-brand-teal py-1 text-sm font-semibold text-foreground focus:outline-none"
                  />
                ) : (
                  <textarea
                    rows={block.type === "bullet" ? 1 : 2}
                    value={block.content}
                    disabled={!canEdit}
                    onChange={(e) => handleBlockChange(block.id, e.target.value)}
                    placeholder={block.type === "bullet" ? "Key decision or point..." : "Write details..."}
                    className="w-full bg-transparent border-b border-transparent focus:border-brand-teal py-1 text-xs text-foreground focus:outline-none resize-none leading-relaxed"
                  />
                )}
              </div>

              {/* Block Actions */}
              {canEdit && (
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 motion-fast shrink-0 pt-0.5">
                  <Tooltip label="Move block up">
                    <button
                      type="button"
                      onClick={() => handleMoveBlock(index, "up")}
                      disabled={index === 0}
                      aria-label="Move block up"
                      className="min-w-[32px] min-h-[32px] flex items-center justify-center hover:bg-surface rounded text-muted-foreground hover:text-foreground disabled:opacity-20 motion-fast focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-teal"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                  </Tooltip>
                  <Tooltip label="Move block down">
                    <button
                      type="button"
                      onClick={() => handleMoveBlock(index, "down")}
                      disabled={index === blocks.length - 1}
                      aria-label="Move block down"
                      className="min-w-[32px] min-h-[32px] flex items-center justify-center hover:bg-surface rounded text-muted-foreground hover:text-foreground disabled:opacity-20 motion-fast focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-teal"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  </Tooltip>
                  <Tooltip label="Delete block">
                    <button
                      type="button"
                      onClick={() => handleDeleteBlock(block.id)}
                      aria-label="Delete block"
                      className="min-w-[32px] min-h-[32px] flex items-center justify-center hover:bg-surface rounded text-muted-foreground hover:text-red-400 motion-fast focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-teal"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </Tooltip>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
