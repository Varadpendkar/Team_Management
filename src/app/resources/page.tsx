// src/app/resources/page.tsx
"use client";

import React, { useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { KnowledgeGraph } from "@/components/resources/KnowledgeGraph";
import { ResourceGrid } from "@/components/resources/ResourceGrid";
import { ResourceModal } from "@/components/resources/ResourceModal";
import { useResourceStore } from "@/stores/resourceStore";
import { useAuthStore } from "@/stores/authStore";
import { Resource } from "@/lib/types/database";
import { Network, LayoutGrid, Plus, Search, BookOpen } from "lucide-react";

export default function ResourcesPage() {
  const { resources, resourceLinks, searchQuery, selectedResourceId, setSearchQuery, setSelectedResourceId } = useResourceStore();
  const { membership } = useAuthStore();

  const [viewMode, setViewMode] = useState<"graph" | "grid">("graph");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<Resource | null>(null);

  const canEdit = membership?.role === "admin" || membership?.role === "member";

  return (
    <AppShell>
      <div className="space-y-5 max-w-7xl mx-auto">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
          <div>
            <h1 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Network className="w-5 h-5 text-brand-teal" />
              Resources & Knowledge Graph
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Interactive 2D force-directed knowledge network and searchable asset repository
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* View Mode Switcher */}
            <div className="flex items-center bg-surface border border-border rounded p-0.5 text-xs">
              <button
                onClick={() => setViewMode("graph")}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors ${
                  viewMode === "graph"
                    ? "bg-surface-elevated text-brand-teal font-medium"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Network className="w-3.5 h-3.5" /> Graph View
              </button>
              <button
                onClick={() => setViewMode("grid")}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors ${
                  viewMode === "grid"
                    ? "bg-surface-elevated text-brand-teal font-medium"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" /> Grid View
              </button>
            </div>

            {canEdit && (
              <button
                onClick={() => setIsAddOpen(true)}
                className="flex items-center gap-1.5 bg-brand-teal hover:bg-brand-teal-muted text-black font-medium text-xs py-1.5 px-3 rounded transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Add Resource
              </button>
            )}
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search resources by title, tag, or content (highlights with glow on graph)..."
            className="w-full bg-surface border border-border rounded pl-9 pr-4 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal placeholder:text-muted-foreground/60"
          />
        </div>

        {/* View Content */}
        {viewMode === "graph" ? (
          <div className="space-y-4">
            <KnowledgeGraph
              resources={resources}
              resourceLinks={resourceLinks}
              searchQuery={searchQuery}
              selectedResourceId={selectedResourceId}
              onSelectResource={(id) => setSelectedResourceId(id)}
            />
            {/* Quick list preview below graph */}
            <div className="pt-2">
              <h3 className="text-xs font-semibold text-foreground mb-3 uppercase tracking-wider">
                All Knowledge Nodes ({resources.length})
              </h3>
              <ResourceGrid
                onEditResource={(res) => setEditingResource(res)}
                onAddResource={() => setIsAddOpen(true)}
              />
            </div>
          </div>
        ) : (
          <ResourceGrid
            onEditResource={(res) => setEditingResource(res)}
            onAddResource={() => setIsAddOpen(true)}
          />
        )}

        {/* Create / Edit Modals */}
        <ResourceModal
          isOpen={isAddOpen}
          onClose={() => setIsAddOpen(false)}
        />
        {editingResource && (
          <ResourceModal
            isOpen={true}
            onClose={() => setEditingResource(null)}
            initialResource={editingResource}
          />
        )}
      </div>
    </AppShell>
  );
}
