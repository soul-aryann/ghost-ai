"use client";

import { useEffect, useRef, useState } from "react";
import {
  Handle,
  NodeResizer,
  Position,
  type NodeProps,
  useReactFlow,
} from "@xyflow/react";

import { NODE_COLORS, type CanvasNode } from "@/types/canvas";

const positions = [
  Position.Top,
  Position.Right,
  Position.Bottom,
  Position.Left,
] as const;

const handleStyle = (
  position: Position,
  type: "source" | "target",
) => {
  const offset =
    position === Position.Left
      ? { left: type === "source" ? -5 : 0 }
      : position === Position.Right
        ? { right: type === "source" ? -5 : 0 }
        : position === Position.Top
          ? { top: type === "source" ? -5 : 0 }
          : { bottom: type === "source" ? -5 : 0 };

  return offset;
};

const handleClassName = (visible: boolean) =>
  `nodrag nopan !z-30 !h-2 !w-2 !border !border-[#18181b] !bg-white transition-opacity ${
    visible ? "!opacity-100" : "opacity-0 group-hover:!opacity-100"
  }`;

function contrastingTextColor(background: string) {
  const normalized = background.replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(normalized)) {
    return "#EDEDED";
  }

  const [red, green, blue] = [0, 2, 4].map((offset) =>
    parseInt(normalized.slice(offset, offset + 2), 16),
  );
  const luminance =
    (0.299 * red + 0.587 * green + 0.114 * blue) / 255;

  return luminance > 0.65 ? "#111111" : "#FFFFFF";
}

export function ShapeGraphic({
  shape,
  stroke,
  selected = false,
  fill = "#111114",
}: {
  shape: CanvasNode["data"]["shape"];
  stroke: string;
  selected?: boolean;
  fill?: string;
}) {
  const borderColor = selected ? "#a1a1aa" : stroke;
  const borderWidth = selected ? 2 : 1;

  if (shape === "rectangle") {
    return (
      <div
        className="h-full w-full rounded-sm"
        style={{
          backgroundColor: fill,
          border: `${borderWidth}px solid ${borderColor}`,
        }}
      />
    );
  }

  if (shape === "pill") {
    return (
      <div
        className="h-full w-full rounded-full"
        style={{
          backgroundColor: fill,
          border: `${borderWidth}px solid ${borderColor}`,
        }}
      />
    );
  }

  if (shape === "circle") {
    return (
      <div
        className="h-full w-full rounded-full"
        style={{
          backgroundColor: fill,
          border: `${borderWidth}px solid ${borderColor}`,
        }}
      />
    );
  }

  return (
    <div className="h-full w-full">
      <svg
        aria-hidden="true"
        className="h-full w-full overflow-visible"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        {shape === "diamond" ? (
          <polygon
            points="50,1 99,50 50,99 1,50"
            fill={fill}
            stroke={borderColor}
            strokeWidth={borderWidth}
            vectorEffect="non-scaling-stroke"
          />
        ) : null}
        {shape === "cylinder" ? (
          <>
            <path
              d="M1 20 L1 80 C1 90 22 99 50 99 C78 99 99 90 99 80 L99 20 Z"
              fill={fill}
              stroke={borderColor}
              strokeWidth={borderWidth}
              vectorEffect="non-scaling-stroke"
            />
            <ellipse
              cx="50"
              cy="20"
              rx="49"
              ry="19"
              fill={fill}
              stroke={borderColor}
              strokeWidth={borderWidth}
              vectorEffect="non-scaling-stroke"
            />
          </>
        ) : null}
        {shape === "hexagon" ? (
          <polygon
            points="25,1 75,1 99,50 75,99 25,99 1,50"
            fill={fill}
            stroke={borderColor}
            strokeWidth={borderWidth}
            vectorEffect="non-scaling-stroke"
          />
        ) : null}
      </svg>
    </div>
  );
}

export function CanvasNodeRenderer({
  id,
  data,
  selected,
}: NodeProps<CanvasNode>) {
  const { updateNodeData } = useReactFlow<CanvasNode>();
  const [hoveredColor, setHoveredColor] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState(false);
  const labelInputRef = useRef<HTMLTextAreaElement>(null);
  const background = data.color || NODE_COLORS[0].background;
  const textColor = data.textColor || NODE_COLORS[0].text;

  useEffect(() => {
    if (!editingLabel) {
      return;
    }

    labelInputRef.current?.focus();
    labelInputRef.current?.select();
  }, [editingLabel]);

  useEffect(() => {
    if (!selected) {
      setEditingLabel(false);
    }
  }, [selected]);

  return (
    <div className="group relative h-full w-full">
      {selected ? (
        <div
          className="nodrag nopan absolute left-1/2 top-0 z-50 flex -translate-x-1/2 -translate-y-[calc(100%+12px)] gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] p-1.5 shadow-lg"
          onPointerDown={(event) => event.stopPropagation()}
          onMouseDown={(event) => event.stopPropagation()}
        >
          {NODE_COLORS.map((color) => {
            const active =
              background.toLowerCase() === color.background.toLowerCase();

            return (
              <button
                key={color.name}
                type="button"
                aria-label={`${color.name} node color`}
                title={color.name}
                className="nodrag nopan h-5 w-5 shrink-0 rounded-full border transition-transform"
                style={{
                  backgroundColor: color.background,
                  borderColor: active ? color.text : "rgba(255,255,255,.18)",
                  boxShadow: hoveredColor === color.text
                    ? `0 0 0 2px ${color.text}55`
                    : active
                      ? `0 0 0 1.5px ${color.text}`
                      : "none",
                  transform: hoveredColor === color.text ? "scale(1.08)" : "scale(1)",
                }}
                onMouseEnter={() => setHoveredColor(color.text)}
                onMouseLeave={() => setHoveredColor(null)}
                onClick={(event) => {
                  event.stopPropagation();
                  updateNodeData(id, {
                    color: color.background,
                    textColor: color.text,
                  });
                }}
              />
            );
          })}
          <label
            className="nodrag nopan relative flex h-5 w-5 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-white/20"
            title="Custom color"
            onPointerDown={(event) => event.stopPropagation()}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <span
              className="pointer-events-none h-full w-full"
              style={{
                background:
                  "conic-gradient(#ef4444, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7, #ef4444)",
              }}
            />
            <input
              type="color"
              aria-label="Custom node color"
              value={/^#[0-9a-f]{6}$/i.test(background) ? background : "#1F1F1F"}
              className="nodrag nopan absolute inset-0 h-full w-full cursor-pointer opacity-0"
              onChange={(event) => {
                const color = event.target.value.toUpperCase();
                updateNodeData(id, {
                  color: color,
                  textColor: contrastingTextColor(color),
                });
              }}
            />
          </label>
        </div>
      ) : null}
      <NodeResizer
        isVisible={selected}
        minWidth={80}
        minHeight={50}
        keepAspectRatio={data.shape === "circle"}
        color="transparent"
        lineStyle={{ opacity: 0 }}
        handleStyle={{
          width: 8,
          height: 8,
          borderRadius: 2,
          backgroundColor: "#d4d4d8",
          border: "1px solid #52525b",
          boxShadow: "0 1px 3px rgba(0,0,0,.55)",
        }}
      />
      {positions.map((position) => (
        <Handle
          key={`target-${position}`}
          id={`target-${position}`}
          type="target"
          position={position}
          isConnectable
          className={handleClassName(selected)}
          style={{
            zIndex: 30,
            ...handleStyle(position, "target"),
          }}
        />
      ))}
      {positions.map((position) => (
        <Handle
          key={`source-${position}`}
          id={`source-${position}`}
          type="source"
          position={position}
          isConnectable
          className={handleClassName(selected)}
          style={{
            zIndex: 31,
            ...handleStyle(position, "source"),
          }}
        />
      ))}
      <ShapeGraphic
        shape={data.shape}
        stroke={textColor}
        selected={selected}
        fill={background}
      />
      <div
        className="absolute inset-0 flex items-center justify-center px-3 text-center text-sm"
        style={{ color: textColor }}
        onDoubleClick={(event) => {
          event.stopPropagation();
          setEditingLabel(true);
        }}
        onPointerDown={(event) => {
          if (editingLabel) {
            event.stopPropagation();
          }
        }}
        onMouseDown={(event) => {
          if (editingLabel) {
            event.stopPropagation();
          }
        }}
      >
        {editingLabel ? (
          <textarea
            ref={labelInputRef}
            value={data.label}
            placeholder="Type a label"
            rows={1}
            className="nodrag nopan nowheel absolute left-3 right-3 top-1/2 h-6 -translate-y-1/2 resize-none overflow-hidden border-0 bg-transparent p-0 text-center text-sm leading-6 outline-none"
            style={{ color: textColor }}
            onPointerDown={(event) => event.stopPropagation()}
            onMouseDown={(event) => event.stopPropagation()}
            onChange={(event) =>
              updateNodeData(id, { label: event.target.value })
            }
            onBlur={() => setEditingLabel(false)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                labelInputRef.current?.blur();
              }
            }}
          />
        ) : data.label ? (
          data.label
        ) : (
          <span className="opacity-45">Label</span>
        )}
      </div>
    </div>
  );
}
