"use client";

import { useState } from "react";
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  useReactFlow,
  type EdgeProps,
} from "@xyflow/react";

import type { CanvasEdge, CanvasNode } from "@/types/canvas";

export function CanvasEdgeRenderer(props: EdgeProps<CanvasEdge>) {
  const {
    id,
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    data,
    selected,
    markerEnd,
  } = props;
  const { updateEdgeData } = useReactFlow<CanvasNode, CanvasEdge>();
  const [hovered, setHovered] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(data?.label ?? "");

  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 0,
  });

  const label = data?.label?.trim() ?? "";
  const active = hovered || Boolean(selected);

  const save = () => {
    updateEdgeData(id, { label: draft.trim() });
    setEditing(false);
  };

  const startEditing = () => {
    setDraft(data?.label ?? "");
    setEditing(true);
  };

  return (
    <>
      <g
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onDoubleClick={(event) => {
          event.stopPropagation();
          startEditing();
        }}
      >
        <BaseEdge
          id={id}
          path={edgePath}
          markerEnd={markerEnd}
          interactionWidth={24}
          style={{
            stroke: active ? "#d4d4d8" : "#71717a",
            strokeWidth: 2,
            strokeLinecap: "round",
            opacity: active ? 1 : 0.72,
            transition: "stroke 120ms ease, opacity 120ms ease",
          }}
        />
      </g>
      <EdgeLabelRenderer>
        <div
          className="nodrag nopan absolute"
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: "all",
            zIndex: 1001,
          }}
          onPointerDown={(event) => event.stopPropagation()}
          onMouseDown={(event) => event.stopPropagation()}
          onDoubleClick={(event) => {
            event.stopPropagation();
            startEditing();
          }}
        >
          {editing ? (
            <input
              autoFocus
              value={draft}
              aria-label="Edge label"
              className="nodrag nopan rounded-full border border-zinc-600 bg-zinc-950 px-2 py-0.5 text-center text-xs text-zinc-100 outline-none"
              style={{ width: `${Math.max(3, draft.length + 1)}ch` }}
              onChange={(event) => setDraft(event.target.value)}
              onBlur={save}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === "Escape") {
                  event.stopPropagation();
                  save();
                }
              }}
            />
          ) : label ? (
            <span className="rounded-full border border-zinc-700 bg-zinc-950 px-2 py-0.5 text-xs text-zinc-200">
              {label}
            </span>
          ) : active ? (
            <span className="rounded-full border border-dashed border-zinc-700/60 px-2 py-0.5 text-xs text-zinc-500">
              Add label
            </span>
          ) : null}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
