"use client";

import "@xyflow/react/dist/style.css";

import {
  Component,
  type DragEvent,
  type ErrorInfo,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
} from "react";
import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  MiniMap,
  ReactFlow,
  useReactFlow,
  type NodeTypes,
} from "@xyflow/react";
import {
  ClientSideSuspense,
  LiveblocksProvider,
  RoomProvider,
} from "@liveblocks/react";
import { useLiveblocksFlow } from "@liveblocks/react-flow";

import { CanvasNodeRenderer } from "@/components/editor/canvas-node";
import {
  SHAPE_DRAG_MIME,
  ShapePanel,
} from "@/components/editor/shape-panel";
import type {
  CanvasEdge,
  CanvasNode,
  CanvasNodeShape,
} from "@/types/canvas";

interface EditorCanvasProps {
  roomId: string;
}

const nodeTypes: NodeTypes = {
  canvasNode: CanvasNodeRenderer,
};

const SHAPE_NAMES: CanvasNodeShape[] = [
  "rectangle",
  "diamond",
  "circle",
  "pill",
  "cylinder",
  "hexagon",
];

function CanvasViewportBridge({
  register,
}: {
  register: (
    converter: (position: { x: number; y: number }) => {
      x: number;
      y: number;
    },
  ) => void;
}) {
  const { screenToFlowPosition } = useReactFlow();

  useEffect(() => {
    register(screenToFlowPosition);
  }, [register, screenToFlowPosition]);

  return null;
}

class LiveblocksErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Liveblocks canvas connection failed", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full items-center justify-center p-6 text-center">
          <p className="text-sm text-red-300">
            Unable to connect to the collaborative canvas.
          </p>
        </div>
      );
    }

    return this.props.children;
  }
}

function FlowCanvas() {
  const { nodes, edges, onNodesChange, onEdgesChange, onConnect } =
    useLiveblocksFlow<CanvasNode, CanvasEdge>({
      nodes: { initial: [] },
      edges: { initial: [] },
      suspense: true,
    });
  const nodeCounter = useRef(0);
  const screenToFlowPosition = useRef<
    ((position: { x: number; y: number }) => { x: number; y: number }) | null
  >(null);

  const registerViewportConverter = (
    converter: (position: { x: number; y: number }) => {
      x: number;
      y: number;
    },
  ) => {
    screenToFlowPosition.current = converter;
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();

    const payload =
      event.dataTransfer.getData(SHAPE_DRAG_MIME) ||
      event.dataTransfer.getData("text/plain");

    if (!payload) {
      return;
    }

    try {
      const dragged = JSON.parse(payload) as {
        shape?: unknown;
        size?: { width?: unknown; height?: unknown };
      };
      if (
        typeof dragged.shape !== "string" ||
        !SHAPE_NAMES.includes(dragged.shape as CanvasNodeShape) ||
        typeof dragged.size?.width !== "number" ||
        typeof dragged.size?.height !== "number" ||
        !screenToFlowPosition.current
      ) {
        return;
      }

      const shape = dragged.shape as CanvasNodeShape;
      const width = dragged.size.width;
      const height = dragged.size.height;
      const position = screenToFlowPosition.current({
        x: event.clientX,
        y: event.clientY,
      });
      nodeCounter.current += 1;
      const node: CanvasNode = {
        id: `${shape}-${Date.now()}-${nodeCounter.current}`,
        type: "canvasNode",
        position,
        data: {
          label: "",
          color: "#525252",
          shape,
        },
        style: { width, height },
      };

      onNodesChange([{ type: "add", item: node }]);
    } catch {
      return;
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0a0a0a]">
      <ReactFlow<CanvasNode, CanvasEdge>
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = "copy";
        }}
        onDrop={handleDrop}
        connectionMode={ConnectionMode.Loose}
        fitView
        style={{ width: "100%", height: "100%", background: "#0a0a0a" }}
      >
        <CanvasViewportBridge register={registerViewportConverter} />
        <MiniMap
          bgColor="#0a0a0a"
          maskColor="rgba(10, 10, 10, 0.72)"
          maskStrokeColor="#525252"
          nodeColor="#525252"
          nodeStrokeColor="#737373"
          style={{ border: "1px solid #262626" }}
        />
        <Background
          variant={BackgroundVariant.Dots}
          gap={24}
          size={1.5}
          bgColor="#0a0a0a"
          color="#3f3f46"
        />
      </ReactFlow>
      <ShapePanel />
    </div>
  );
}

export function EditorCanvas({ roomId }: EditorCanvasProps) {
  const authEndpoint = useMemo(
    () => async (room?: string) => {
      const response = await fetch("/api/liveblocks-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ room: room ?? roomId }),
      });

      if (!response.ok) {
        throw new Error("Liveblocks authentication failed");
      }

      return (await response.json()) as { token: string };
    },
    [roomId],
  );

  return (
    <LiveblocksErrorBoundary>
      <LiveblocksProvider authEndpoint={authEndpoint}>
        <RoomProvider
          id={roomId}
          initialPresence={{ cursor: null, isThinking: false }}
        >
          <ClientSideSuspense
            fallback={
              <div className="flex h-full items-center justify-center">
                <p className="text-sm text-muted-foreground">
                  Loading canvas...
                </p>
              </div>
            }
          >
            <FlowCanvas />
          </ClientSideSuspense>
        </RoomProvider>
      </LiveblocksProvider>
    </LiveblocksErrorBoundary>
  );
}
