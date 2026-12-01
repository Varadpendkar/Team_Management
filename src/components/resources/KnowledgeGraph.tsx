// src/components/resources/KnowledgeGraph.tsx
"use client";

import React, { useRef, useEffect } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FileText, Link2, BookOpen, Package, LayoutTemplate } from "lucide-react";
import { Resource, ResourceLink } from "@/lib/types/database";

interface Node {
  id: string;
  title: string;
  type: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

interface KnowledgeGraphProps {
  resources: Resource[];
  resourceLinks: ResourceLink[];
  searchQuery: string;
  selectedResourceId: string | null;
  onSelectResource: (id: string | null) => void;
}

const TYPE_COLORS: Record<string, string> = {
  document: "#14B8A6", // teal
  link: "#8B5CF6",     // violet
  guide: "#F59E0B",    // amber
  asset: "#06B6D4",    // cyan
  template: "#EC4899", // pink
};

export function KnowledgeGraph({
  resources,
  resourceLinks,
  searchQuery,
  selectedResourceId,
  onSelectResource,
}: KnowledgeGraphProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingNodeRef = useRef<Node | null>(null);
  const nodesRef = useRef<Node[]>([]);
  const animationFrameRef = useRef<number | null>(null);

  // Refs for frame-level reads without restarting the animation loop
  const hoveredNodeIdRef = useRef<string | null>(null);
  const selectedResourceIdRef = useRef<string | null>(selectedResourceId);
  const searchQueryRef = useRef<string>(searchQuery);
  const iconBitmapsRef = useRef<Record<string, ImageBitmap>>({});

  // Sync props -> refs without tearing down the render loop
  useEffect(() => {
    selectedResourceIdRef.current = selectedResourceId;
  }, [selectedResourceId]);

  useEffect(() => {
    searchQueryRef.current = searchQuery;
  }, [searchQuery]);

  // Pre-render Lucide icons once at mount and cache as ImageBitmap objects
  useEffect(() => {
    let cancelled = false;

    const iconMap: Record<string, React.ReactElement> = {
      document: <FileText color={TYPE_COLORS.document} size={16} strokeWidth={2} />,
      link: <Link2 color={TYPE_COLORS.link} size={16} strokeWidth={2} />,
      guide: <BookOpen color={TYPE_COLORS.guide} size={16} strokeWidth={2} />,
      asset: <Package color={TYPE_COLORS.asset} size={16} strokeWidth={2} />,
      template: <LayoutTemplate color={TYPE_COLORS.template} size={16} strokeWidth={2} />,
    };

    const loadIcons = async () => {
      const bitmaps: Record<string, ImageBitmap> = {};
      await Promise.all(
        Object.entries(iconMap).map(async ([type, element]) => {
          try {
            let svgMarkup = renderToStaticMarkup(element);
            if (!svgMarkup.includes("xmlns=")) {
              svgMarkup = svgMarkup.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
            }
            const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
            const url = URL.createObjectURL(blob);
            try {
              const img = new Image(16, 16);
              await new Promise<void>((resolve, reject) => {
                img.onload = () => resolve();
                img.onerror = (e) => reject(e);
                img.src = url;
              });
              const bitmap = await createImageBitmap(img);
              bitmaps[type] = bitmap;
            } finally {
              URL.revokeObjectURL(url);
            }
          } catch (err) {
            console.warn(`Failed to pre-render icon for ${type}:`, err);
          }
        })
      );

      if (!cancelled) {
        iconBitmapsRef.current = bitmaps;
      } else {
        Object.values(bitmaps).forEach((b) => b.close());
      }
    };

    loadIcons();

    return () => {
      cancelled = true;
      Object.values(iconBitmapsRef.current).forEach((b) => b.close());
      iconBitmapsRef.current = {};
    };
  }, []);

  // Initialize or update node positions
  useEffect(() => {
    const width = 900;
    const height = 480;
    const existingMap = new Map<string, Node>(nodesRef.current.map((n) => [n.id, n]));

    const newNodes: Node[] = resources.map((r, i) => {
      const existing = existingMap.get(r.id);
      if (existing) {
        return { ...existing, title: r.title, type: r.type };
      }
      const angle = (i / Math.max(1, resources.length)) * 2 * Math.PI;
      const radius = 150 + (i % 3) * 35;
      return {
        id: r.id,
        title: r.title,
        type: r.type,
        x: width / 2 + Math.cos(angle) * radius + (Math.random() - 0.5) * 20,
        y: height / 2 + Math.sin(angle) * radius + (Math.random() - 0.5) * 20,
        vx: 0,
        vy: 0,
        radius: 18,
      };
    });

    nodesRef.current = newNodes;
  }, [resources]);

  // Force-directed simulation loop and canvas renderer (depends ONLY on resourceLinks)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let isRunning = true;

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;
      const nodes = nodesRef.current;

      const selectedId = selectedResourceIdRef.current;
      const hoveredId = hoveredNodeIdRef.current;
      const query = searchQueryRef.current.trim().toLowerCase();
      const bitmaps = iconBitmapsRef.current;

      // Build adjacency list for highlights from current selectedId ref
      const connectedNodeIds = new Set<string>();
      if (selectedId) {
        connectedNodeIds.add(selectedId);
        resourceLinks.forEach((link) => {
          if (link.resource_a_id === selectedId) connectedNodeIds.add(link.resource_b_id);
          if (link.resource_b_id === selectedId) connectedNodeIds.add(link.resource_a_id);
        });
      }

      // 1. Force simulation step
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[j].x - nodes[i].x;
          const dy = nodes[j].y - nodes[i].y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          if (dist < 220) {
            const force = ((220 - dist) / dist) * 0.4;
            nodes[i].vx -= (dx / dist) * force;
            nodes[i].vy -= (dy / dist) * force;
            nodes[j].vx += (dx / dist) * force;
            nodes[j].vy += (dy / dist) * force;
          }
        }
      }

      resourceLinks.forEach((link) => {
        const source = nodes.find((n) => n.id === link.resource_a_id);
        const target = nodes.find((n) => n.id === link.resource_b_id);
        if (source && target) {
          const dx = target.x - source.x;
          const dy = target.y - source.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const desiredDist = 120;
          const force = (dist - desiredDist) * 0.02;
          source.vx += (dx / dist) * force;
          source.vy += (dy / dist) * force;
          target.vx -= (dx / dist) * force;
          target.vy -= (dy / dist) * force;
        }
      });

      const centerX = width / 2;
      const centerY = height / 2;
      nodes.forEach((node) => {
        if (node !== draggingNodeRef.current) {
          node.vx += (centerX - node.x) * 0.005;
          node.vy += (centerY - node.y) * 0.005;

          node.vx *= 0.88;
          node.vy *= 0.88;

          node.x += node.vx;
          node.y += node.vy;

          node.x = Math.max(node.radius + 10, Math.min(width - node.radius - 10, node.x));
          node.y = Math.max(node.radius + 10, Math.min(height - node.radius - 10, node.y));
        }
      });

      // 2. Draw to Canvas
      ctx.clearRect(0, 0, width, height);

      // Subtle background grid
      ctx.strokeStyle = "#17181C";
      ctx.lineWidth = 1;
      const step = 40;
      for (let x = 0; x < width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Draw Edges
      resourceLinks.forEach((link) => {
        const source = nodes.find((n) => n.id === link.resource_a_id);
        const target = nodes.find((n) => n.id === link.resource_b_id);
        if (!source || !target) return;

        const isConnectedToSelected =
          selectedId && (source.id === selectedId || target.id === selectedId);

        ctx.beginPath();
        ctx.moveTo(source.x, source.y);
        ctx.lineTo(target.x, target.y);

        if (selectedId) {
          ctx.strokeStyle = isConnectedToSelected ? "#14B8A6" : "#23252A";
          ctx.lineWidth = isConnectedToSelected ? 2 : 1;
        } else {
          ctx.strokeStyle = "#2A2D33";
          ctx.lineWidth = 1.5;
        }
        ctx.stroke();
      });

      // Draw Nodes
      nodes.forEach((node) => {
        const isSelected = selectedId === node.id;
        const isConnected = connectedNodeIds.has(node.id);
        const isHovered = hoveredId === node.id;
        const matchesSearch =
          query.length > 0 && node.title.toLowerCase().includes(query);

        let alpha = 1.0;
        if (selectedId && !isConnected) {
          alpha = 0.2;
        }

        ctx.save();
        ctx.globalAlpha = alpha;

        if (matchesSearch) {
          ctx.shadowColor = "#14B8A6";
          ctx.shadowBlur = 18;
        } else if (isSelected) {
          ctx.shadowColor = "#F59E0B";
          ctx.shadowBlur = 12;
        }

        if (isSelected || isHovered) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, node.radius + 4, 0, Math.PI * 2);
          ctx.strokeStyle = isSelected ? "#F59E0B" : "#F4F4F5";
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        const color = TYPE_COLORS[node.type] || "#14B8A6";
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        ctx.fillStyle = "#141518";
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = isSelected ? 3 : 2;
        ctx.stroke();

        // Reset shadow before drawing crisp cached icon
        ctx.shadowBlur = 0;

        // Draw pre-rendered Lucide ImageBitmap centered (16x16)
        const iconBitmap = bitmaps[node.type] || bitmaps.document;
        if (iconBitmap) {
          ctx.drawImage(iconBitmap, node.x - 8, node.y - 8, 16, 16);
        }

        // Node Label
        ctx.fillStyle = isSelected ? "#F4F4F5" : "#A1A1AA";
        ctx.font = "11px -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        const label = node.title.length > 16 ? node.title.substring(0, 14) + "…" : node.title;
        ctx.fillText(label, node.x, node.y + node.radius + 6);

        ctx.restore();
      });

      if (isRunning) {
        animationFrameRef.current = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      isRunning = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [resourceLinks]);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    const clicked = nodesRef.current.find((n) => {
      const dx = n.x - x;
      const dy = n.y - y;
      return Math.sqrt(dx * dx + dy * dy) <= n.radius + 6;
    });

    if (clicked) {
      draggingNodeRef.current = clicked;
      onSelectResource(clicked.id === selectedResourceIdRef.current ? null : clicked.id);
    } else {
      onSelectResource(null);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    if (draggingNodeRef.current) {
      draggingNodeRef.current.x = x;
      draggingNodeRef.current.y = y;
      draggingNodeRef.current.vx = 0;
      draggingNodeRef.current.vy = 0;
    } else {
      const hovered = nodesRef.current.find((n) => {
        const dx = n.x - x;
        const dy = n.y - y;
        return Math.sqrt(dx * dx + dy * dy) <= n.radius + 6;
      });
      hoveredNodeIdRef.current = hovered ? hovered.id : null;
    }
  };

  const handleMouseUp = () => {
    draggingNodeRef.current = null;
  };

  return (
    <div className="relative bg-surface border border-border rounded-lg overflow-hidden">
      <div className="absolute top-3 left-4 z-10 flex items-center gap-3 text-[11px] text-muted-foreground pointer-events-none">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-brand-teal" /> Document
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-brand-violet" /> Link
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-brand-amber" /> Guide
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-cyan-400" /> Asset
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-pink-500" /> Template
        </span>
      </div>

      <div className="absolute top-3 right-4 z-10 text-[10px] text-muted-foreground/70 pointer-events-none">
        Click node to isolate cluster • Drag to reorganize
      </div>

      <canvas
        ref={canvasRef}
        width={900}
        height={480}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        className="w-full h-[480px] cursor-crosshair block"
      />
    </div>
  );
}
