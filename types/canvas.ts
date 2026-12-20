import type { Edge, Node } from "@xyflow/react";

export type CanvasNodeShape =
  | "rectangle"
  | "diamond"
  | "circle"
  | "pill"
  | "cylinder"
  | "hexagon";

export type NodeColorPair = {
  name: string;
  background: string;
  text: string;
};

export const NODE_COLORS: NodeColorPair[] = [
  { name: "Neutral", background: "#1F1F1F", text: "#EDEDED" },
  { name: "Blue", background: "#10233D", text: "#52A8FF" },
  { name: "Purple", background: "#2E1938", text: "#BF7AF0" },
  { name: "Orange", background: "#331B00", text: "#FF990A" },
  { name: "Red", background: "#3C1618", text: "#FF6166" },
  { name: "Pink", background: "#3A1726", text: "#F75F8F" },
  { name: "Green", background: "#0F2E18", text: "#62C073" },
  { name: "Teal", background: "#062822", text: "#0AC7B4" },
];

export type CanvasNodeData = {
  label: string;
  color: string;
  textColor: string;
  shape: CanvasNodeShape;
};

export type CanvasEdgeData = {
  label?: string;
};

export type CanvasNode = Node<CanvasNodeData, "canvasNode">;
export type CanvasEdge = Edge<CanvasEdgeData, "canvasEdge">;
