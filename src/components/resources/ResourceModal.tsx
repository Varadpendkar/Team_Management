// src/components/resources/ResourceModal.tsx
"use client";

import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import { Modal } from "@/components/common/Modal";
import { useResourceStore } from "@/stores/resourceStore";
import { useAuthStore } from "@/stores/authStore";
import { Resource, ResourceType } from "@/lib/types/database";

interface ResourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialResource?: Resource | null;
}

export function ResourceModal({ isOpen, onClose, initialResource }: ResourceModalProps) {
  const { resources, resourceLinks, createResource, updateResource } = useResourceStore();
  const { currentTeam } = useAuthStore();

  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [content, setContent] = useState("");
  const [type, setType] = useState<ResourceType>("document");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [linkedResourceIds, setLinkedResourceIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setErrorMsg(null);
    if (initialResource) {
      setTitle(initialResource.title);
      setUrl(initialResource.url || "");
      setContent(initialResource.content || "");
      setType(initialResource.type);
      setTags(initialResource.tags || []);
      // Find current links
      const currentLinks = resourceLinks
        .filter(
          (l) =>
            l.resource_a_id === initialResource.id ||
            l.resource_b_id === initialResource.id
        )
        .map((l) =>
          l.resource_a_id === initialResource.id ? l.resource_b_id : l.resource_a_id
        );
      setLinkedResourceIds(currentLinks);
    } else {
      setTitle("");
      setUrl("");
      setContent("");
      setType("document");
      setTags([]);
      setLinkedResourceIds([]);
    }
  }, [initialResource, resourceLinks, isOpen]);

  const handleAddTag = () => {
    const trimmed = tagInput.trim().toLowerCase();
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed]);
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const toggleLink = (resId: string) => {
    if (linkedResourceIds.includes(resId)) {
      setLinkedResourceIds(linkedResourceIds.filter((id) => id !== resId));
    } else {
      setLinkedResourceIds([...linkedResourceIds, resId]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentTeam || !title.trim()) return;

    setIsSubmitting(true);
    setErrorMsg(null);

    let res;
    if (initialResource && initialResource.id) {
      res = await updateResource(
        initialResource.id,
        {
          title: title.trim(),
          url: url.trim() || null,
          content,
          tags,
          type,
        },
        linkedResourceIds
      );
    } else {
      res = await createResource(
        currentTeam.id,
        {
          title: title.trim(),
          url: url.trim() || null,
          content,
          tags,
          type,
        },
        linkedResourceIds
      );
    }

    setIsSubmitting(false);
    if (!res.success) {
      const msg = res.error || "Failed to save resource";
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }
    toast.success(initialResource && initialResource.id ? "Resource updated" : "Resource created");
    onClose();
  };

  const availableResources = resources.filter((r) => !initialResource || r.id !== initialResource.id);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialResource ? "Edit Knowledge Resource" : "Add Knowledge Resource"}
      description="Documents, links, templates, and connected knowledge graph nodes"
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-2.5 bg-red-950/40 border border-red-800/60 rounded text-xs text-red-200">
            {errorMsg}
          </div>
        )}
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Brand Positioning Guidelines"
              className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Resource Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as ResourceType)}
              className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal capitalize"
            >
              <option value="document">Document</option>
              <option value="link">Link</option>
              <option value="guide">Guide</option>
              <option value="asset">Asset</option>
              <option value="template">Template</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            External URL (Optional)
          </label>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://..."
            className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Content / Documentation
          </label>
          <textarea
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write notes, markdown summary, instructions or knowledge snippets..."
            className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal"
          />
        </div>

        {/* Tags input */}
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Tags
          </label>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddTag();
                }
              }}
              placeholder="Type tag and press Add or Enter..."
              className="flex-1 bg-surface-elevated border border-border rounded px-3 py-1.5 text-xs text-foreground focus:outline-none focus:border-brand-teal"
            />
            <button
              type="button"
              onClick={handleAddTag}
              className="px-3 py-1.5 bg-surface-elevated hover:bg-surface-hover border border-border text-xs rounded text-foreground font-medium"
            >
              Add Tag
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 min-h-[24px]">
            {tags.map((t) => (
              <span
                key={t}
                className="inline-flex items-center gap-1 text-[11px] bg-surface-elevated border border-border px-2 py-0.5 rounded text-brand-teal"
              >
                #{t}
                <button
                  type="button"
                  onClick={() => handleRemoveTag(t)}
                  className="hover:text-red-400 font-bold ml-1"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>

        {/* Related Resource Picker */}
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Related Knowledge Nodes (Graph Connections)
          </label>
          <div className="max-h-36 overflow-y-auto border border-border rounded p-2 bg-surface-subtle space-y-1">
            {availableResources.length === 0 ? (
              <p className="text-[11px] text-muted-foreground italic">No other resources available to link yet.</p>
            ) : (
              availableResources.map((res) => {
                const isLinked = linkedResourceIds.includes(res.id);
                return (
                  <label
                    key={res.id}
                    className="flex items-center gap-2 p-1.5 hover:bg-surface-elevated rounded cursor-pointer text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={isLinked}
                      onChange={() => toggleLink(res.id)}
                      className="accent-brand-teal rounded"
                    />
                    <span className="text-foreground truncate flex-1">{res.title}</span>
                    <span className="text-[10px] text-muted-foreground uppercase">{res.type}</span>
                  </label>
                );
              })
            )}
          </div>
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
            {isSubmitting ? "Saving..." : initialResource ? "Update Resource" : "Create Resource"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
