"use client";

import type { NodeProps } from "@xyflow/react";

import type { CanvasNode } from "@/types/canvas";

export function CanvasNodeRenderer({ data }: NodeProps<CanvasNode>) {
  const stroke = data.color;
  const fill = "#111114";

  return (
    <div className="relative h-full w-full">
      <svg
        aria-hidden="true"
        className="absolute inset-0 h-full w-full overflow-visible"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        {data.shape === "rectangle" ? (
          <rect x="1" y="1" width="98" height="98" rx="2" fill={fill} stroke={stroke} strokeWidth="1" vectorEffect="non-scaling-stroke" />
        ) : null}
        {data.shape === "diamond" ? (
          <polygon points="50,1 99,50 50,99 1,50" fill={fill} stroke={stroke} strokeWidth="1" vectorEffect="non-scaling-stroke" />
        ) : null}
        {data.shape === "circle" ? (
          <ellipse cx="50" cy="50" rx="49" ry="49" fill={fill} stroke={stroke} strokeWidth="1" vectorEffect="non-scaling-stroke" />
        ) : null}
        {data.shape === "pill" ? (
          <rect x="1" y="1" width="98" height="98" rx="49" fill={fill} stroke={stroke} strokeWidth="1" vectorEffect="non-scaling-stroke" />
        ) : null}
        {data.shape === "cylinder" ? (
          <>
            <rect x="1" y="20" width="98" height="60" fill={fill} stroke={stroke} strokeWidth="1" vectorEffect="non-scaling-stroke" />
            <ellipse cx="50" cy="20" rx="49" ry="19" fill={fill} stroke={stroke} strokeWidth="1" vectorEffect="non-scaling-stroke" />
            <ellipse cx="50" cy="80" rx="49" ry="19" fill={fill} stroke={stroke} strokeWidth="1" vectorEffect="non-scaling-stroke" />
          </>
        ) : null}
        {data.shape === "hexagon" ? (
          <polygon points="25,1 75,1 99,50 75,99 25,99 1,50" fill={fill} stroke={stroke} strokeWidth="1" vectorEffect="non-scaling-stroke" />
        ) : null}
      </svg>
      <div className="absolute inset-0 flex items-center justify-center px-3 text-center text-sm text-[#f0f0f4]">
        {data.label}
      </div>
    </div>
  );
}
