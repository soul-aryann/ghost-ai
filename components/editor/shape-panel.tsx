"use client";

import {
  Circle,
  Cylinder,
  Diamond,
  Hexagon,
  Pill,
  RectangleHorizontal,
  type LucideIcon,
} from "lucide-react";

import type { CanvasNodeShape } from "@/types/canvas";

export const SHAPE_DRAG_MIME = "application/x-ghost-ai-shape";

export const SHAPE_SIZES: Record<
  CanvasNodeShape,
  { width: number; height: number }
> = {
  rectangle: { width: 180, height: 100 },
  diamond: { width: 180, height: 140 },
  circle: { width: 120, height: 120 },
  pill: { width: 180, height: 80 },
  cylinder: { width: 160, height: 120 },
  hexagon: { width: 180, height: 140 },
};

const SHAPES: Array<{
  shape: CanvasNodeShape;
  label: string;
  icon: LucideIcon;
}> = [
  { shape: "rectangle", label: "Rectangle", icon: RectangleHorizontal },
  { shape: "diamond", label: "Diamond", icon: Diamond },
  { shape: "circle", label: "Circle", icon: Circle },
  { shape: "pill", label: "Pill", icon: Pill },
  { shape: "cylinder", label: "Cylinder", icon: Cylinder },
  { shape: "hexagon", label: "Hexagon", icon: Hexagon },
];

export function ShapePanel() {
  return (
    <div className="absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[#2a2a30] bg-[#111114]/95 p-2 shadow-lg">
      {SHAPES.map(({ shape, label, icon: Icon }) => (
        <button
          key={shape}
          type="button"
          draggable
          aria-label={`Drag ${label}`}
          title={label}
          className="flex size-9 cursor-grab items-center justify-center rounded-full text-[#c0c0cc] transition-colors hover:bg-[#26262c] hover:text-[#f0f0f4] active:cursor-grabbing"
          onDragStart={(event) => {
            const payload = JSON.stringify({
              shape,
              size: SHAPE_SIZES[shape],
            });
            event.dataTransfer.effectAllowed = "copy";
            event.dataTransfer.setData(SHAPE_DRAG_MIME, payload);
            event.dataTransfer.setData("text/plain", payload);
          }}
        >
          <Icon className="size-5" strokeWidth={1.7} />
        </button>
      ))}
    </div>
  );
}
