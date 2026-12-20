"use client";

import { useCallback } from "react";

import type { CanvasEdge, CanvasNode } from "@/types/canvas";

export type CanvasSaveStatus = "idle" | "saved" | "saving" | "error";

interface UseCanvasAutosaveOptions {
  projectId: string;
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  enabled: boolean;
  onStatusChange: (status: CanvasSaveStatus) => void;
}

export function useCanvasAutosave({
  projectId,
  nodes,
  edges,
  enabled,
  onStatusChange,
}: UseCanvasAutosaveOptions) {
  const save = useCallback(async () => {
    if (!enabled) return;

    onStatusChange("saving");
    try {
      const response = await fetch(`/api/projects/${projectId}/canvas`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nodes, edges }),
      });
      if (!response.ok) throw new Error("Canvas save failed");
      onStatusChange("saved");
    } catch {
      onStatusChange("error");
    }
  }, [edges, enabled, nodes, onStatusChange, projectId]);

  return { save };
}
