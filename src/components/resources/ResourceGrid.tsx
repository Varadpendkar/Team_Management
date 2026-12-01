// src/components/resources/ResourceGrid.tsx
"use client";

import React from "react";
import { Resource } from "@/lib/types/database";
import { useResourceStore } from "@/stores/resourceStore";
import { useAuthStore } from "@/stores/authStore";
import { Badge } from "@/components/common/Badge";
import { formatDate } from "@/lib/utils";
import { ExternalLink, Edit2, Trash2, FileText, Link as LinkIcon, BookOpen, Layers, Sparkles } from "lucide-react";

interface ResourceGridProps {
  onEditResource: (resource: Resource) => void;
}

export function ResourceGrid({ onEditResource }: ResourceGridProps) {
  const { resources, selectedTag, searchQuery, setSelectedTag, deleteResource } = useResourceStore();
  const { membership } = useAuthStore();

  const canEdit = membership?.role === "admin" || membership?.role === "member";

  // Filter resources by selected tag and search query
  const filtered = resources.filter((res) => {
    const matchesTag = !selectedTag || res.tags.includes(selectedTag);
    const matchesSearch =
      !searchQuery.trim() ||
      res.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      res.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      res.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesTag && matchesSearch;
  });

  // Extract all unique tags
  const allTags = Array.from(new Set(resources.flatMap((r) => r.tags)));

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "document":
        return <FileText className="w-3.5 h-3.5 text-brand-teal" />;
      case "link":
        return <LinkIcon className="w-3.5 h-3.5 text-brand-violet" />;
      case "guide":
        return <BookOpen className="w-3.5 h-3.5 text-brand-amber" />;
      case "asset":
        return <Layers className="w-3.5 h-3.5 text-cyan-400" />;
      default:
        return <Sparkles className="w-3.5 h-3.5 text-pink-400" />;
    }
  };

  return (
    <div className="space-y-4">
      {/* Tag Filter Pills */}
      {allTags.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setSelectedTag(null)}
            className={`text-xs px-2.5 py-1 rounded transition-colors ${
              !selectedTag
                ? "bg-surface-elevated text-foreground border border-border"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            All Tags
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
              className={`text-xs px-2.5 py-1 rounded transition-colors ${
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

      {/* Grid Cards */}
      {filtered.length === 0 ? (
        <div className="bg-surface border border-border rounded-lg p-10 text-center text-xs text-muted-foreground">
          No resources found matching the criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filtered.map((res) => (
            <div
              key={res.id}
              className="bg-surface hover:bg-surface-elevated border border-border rounded-lg p-4 flex flex-col justify-between transition-colors group"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {getTypeIcon(res.type)}
                    <h3 className="text-xs font-semibold text-foreground truncate" title={res.title}>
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

                {/* Tags */}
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
              <div className="pt-3 border-t border-border/50 flex items-center justify-between text-[10px] text-muted-foreground">
                <span>{formatDate(res.created_at)}</span>

                <div className="flex items-center gap-2">
                  {res.url && (
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1 hover:text-brand-teal text-muted-foreground transition-colors"
                      title="Open external link"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}

                  {canEdit && (
                    <>
                      <button
                        onClick={() => onEditResource(res)}
                        className="p-1 hover:text-foreground text-muted-foreground transition-colors"
                        title="Edit resource"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm("Delete this resource?")) {
                            deleteResource(res.id);
                          }
                        }}
                        className="p-1 hover:text-red-400 text-muted-foreground transition-colors"
                        title="Delete resource"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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
