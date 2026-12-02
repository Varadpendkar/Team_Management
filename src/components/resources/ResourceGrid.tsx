// src/components/resources/ResourceGrid.tsx
"use client";

import React from "react";
import { toast } from "sonner";
import { Resource } from "@/lib/types/database";
import { useResourceStore } from "@/stores/resourceStore";
import { useAuthStore } from "@/stores/authStore";
import { Badge } from "@/components/common/Badge";
import { Skeleton } from "@/components/common/Skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { Tooltip } from "@/components/common/Tooltip";
import { formatDate } from "@/lib/utils";
import {
  ExternalLink,
  Edit2,
  Trash2,
  FileText,
  Link as LinkIcon,
  BookOpen,
  Layers,
  Sparkles,
} from "lucide-react";

interface ResourceGridProps {
  onEditResource: (resource: Resource) => void;
  onAddResource?: () => void;
}

export function ResourceGrid({
  onEditResource,
  onAddResource,
}: ResourceGridProps) {
  const {
    resources,
    isLoading,
    selectedTag,
    searchQuery,
    setSelectedTag,
    deleteResource,
  } = useResourceStore();
  const { membership } = useAuthStore();

  const canEdit =
    membership?.role === "admin" || membership?.role === "member";

  const filtered = resources.filter((res) => {
    const matchesTag = !selectedTag || res.tags.includes(selectedTag);
    const matchesSearch =
      !searchQuery.trim() ||
      res.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      res.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      res.tags.some((t) =>
        t.toLowerCase().includes(searchQuery.toLowerCase())
      );

    return matchesTag && matchesSearch;
  });

  const allTags = Array.from(new Set(resources.flatMap((r) => r.tags)));

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this resource?")) return;
    const res = await deleteResource(id);
    if (!res.success) {
      toast.error(res.error || "Failed to delete resource");
    } else {
      toast.success("Resource deleted");
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "document":
        return <FileText className="w-3.5 h-3.5 text-brand-teal shrink-0" />;
      case "link":
        return <LinkIcon className="w-3.5 h-3.5 text-brand-violet shrink-0" />;
      case "guide":
        return <BookOpen className="w-3.5 h-3.5 text-brand-amber shrink-0" />;
      case "asset":
        return <Layers className="w-3.5 h-3.5 text-cyan-400 shrink-0" />;
      default:
        return <Sparkles className="w-3.5 h-3.5 text-pink-400 shrink-0" />;
    }
  };

  if (isLoading && resources.length === 0) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Tag Filter Pills */}
      {allTags.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setSelectedTag(null)}
            className={`text-xs px-2.5 py-1 rounded motion-fast ${
              !selectedTag
                ? "bg-surface-elevated text-foreground border border-border"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            All Tags
          </button>
          {allTags.map((tag) => (
            <button
              type="button"
              key={tag}
              onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
              className={`text-xs px-2.5 py-1 rounded motion-fast ${
                selectedTag === tag
                  ? "bg-brand-teal-surface text-brand-teal border border-brand-teal/40"
                  : "bg-surface text-muted-foreground hover:text-foreground border border-border"
              }`}
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      {/* Grid Cards / Empty State */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={
            resources.length === 0
              ? "No resources in knowledge base"
              : "No matching resources"
          }
          description={
            resources.length === 0
              ? "Store docs, links, templates, and link them together in the knowledge graph."
              : "Try clearing your search query or tag filter."
          }
          actionLabel={
            resources.length === 0 && canEdit
              ? "Add your first resource"
              : undefined
          }
          onAction={
            resources.length === 0 && canEdit ? onAddResource : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filtered.map((res) => (
            <div
              key={res.id}
              className="bg-surface hover:bg-surface-elevated border border-border rounded-lg p-4 flex flex-col justify-between motion-fast group"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {getTypeIcon(res.type)}
                    <h3
                      className="text-sm font-semibold text-foreground truncate"
                      title={res.title}
                    >
                      {res.title}
                    </h3>
                  </div>

                  <Badge variant="outline" size="sm" className="capitalize">
                    {res.type}
                  </Badge>
                </div>

                {res.content && (
                  <p className="text-xs text-muted-foreground line-clamp-3 mb-3 leading-relaxed">
                    {res.content}
                  </p>
                )}

                {res.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-3">
                    {res.tags.map((t) => (
                      <span
                        key={t}
                        className="text-[10px] text-brand-teal font-mono bg-brand-teal-surface/40 px-1.5 py-0.5 rounded"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="pt-2.5 border-t border-border/50 flex items-center justify-between text-[10px] text-muted-foreground/80">
                <span className="font-mono">{formatDate(res.created_at)}</span>

                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 motion-fast">
                  {res.url && (
                    <Tooltip label="Open external link">
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="Open external link"
                        className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded hover:bg-surface hover:text-brand-teal text-muted-foreground motion-fast focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-teal"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </Tooltip>
                  )}

                  {canEdit && (
                    <>
                      <Tooltip label="Edit resource">
                        <button
                          type="button"
                          onClick={() => onEditResource(res)}
                          aria-label="Edit resource"
                          className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded hover:bg-surface hover:text-foreground text-muted-foreground motion-fast focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-teal"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </Tooltip>
                      <Tooltip label="Delete resource">
                        <button
                          type="button"
                          onClick={() => handleDelete(res.id)}
                          aria-label="Delete resource"
                          className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded hover:bg-surface hover:text-red-400 text-muted-foreground motion-fast focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-teal"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </Tooltip>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
