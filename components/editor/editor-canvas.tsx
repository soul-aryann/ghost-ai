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
  MarkerType,
  Panel,
  ReactFlow,
  useReactFlow,
  type EdgeTypes,
  type NodeTypes,
} from "@xyflow/react";
import {
  ClientSideSuspense,
  LiveblocksProvider,
  RoomProvider,
  useCanRedo,
  useCanUndo,
  useRedo,
  useUndo,
} from "@liveblocks/react";
import { useLiveblocksFlow } from "@liveblocks/react-flow";
import {
  Maximize2,
  Redo2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

import { CanvasNodeRenderer } from "@/components/editor/canvas-node";
import { CanvasEdgeRenderer } from "@/components/editor/canvas-edge";
import {
  SHAPE_DRAG_MIME,
  ShapePanel,
} from "@/components/editor/shape-panel";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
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

const edgeTypes: EdgeTypes = {
  canvasEdge: CanvasEdgeRenderer,
};

const SHAPE_NAMES: CanvasNodeShape[] = [
  "rectangle",
  "diamond",
  "circle",
  "pill",
  "cylinder",
  "hexagon",
];

const defaultEdgeOptions = {
  type: "canvasEdge",
  style: { stroke: "#71717a", strokeWidth: 2 },
  markerEnd: {
    type: MarkerType.ArrowClosed,
    color: "#71717a",
  },
};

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

function CanvasControls() {
  const reactFlow = useReactFlow<CanvasNode, CanvasEdge>();
  const undo = useUndo();
  const redo = useRedo();
  const canUndo = useCanUndo();
  const canRedo = useCanRedo();

  useKeyboardShortcuts({ reactFlow, undo, redo });

  const buttonClassName =
    "nodrag nopan flex size-8 items-center justify-center rounded-full text-[#c0c0cc] transition-colors hover:bg-[#26262c] hover:text-[#f0f0f4] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-[#c0c0cc]";

  return (
    <Panel
      position="bottom-left"
      className="!m-0"
      style={{ marginLeft: 20, marginBottom: 80 }}
    >
      <div className="nodrag nopan flex items-center gap-1 rounded-full border border-[#2a2a30] bg-[#111114]/95 p-1.5 shadow-lg">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Zoom out"
            title="Zoom out (-)"
            className={buttonClassName}
            onClick={() => reactFlow.zoomOut({ duration: 200 })}
          >
            <ZoomOut className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Fit view"
            title="Fit view"
            className={buttonClassName}
            onClick={() => reactFlow.fitView({ duration: 200 })}
          >
            <Maximize2 className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Zoom in"
            title="Zoom in (+)"
            className={buttonClassName}
            onClick={() => reactFlow.zoomIn({ duration: 200 })}
          >
            <ZoomIn className="size-4" />
          </button>
        </div>
        <div className="h-5 w-px bg-[#34343b]" />
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Undo"
            title="Undo (Ctrl/Cmd+Z)"
            className={buttonClassName}
            disabled={!canUndo}
            onClick={undo}
          >
            <Undo2 className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Redo"
            title="Redo (Ctrl/Cmd+Shift+Z)"
            className={buttonClassName}
            disabled={!canRedo}
            onClick={redo}
          >
            <Redo2 className="size-4" />
          </button>
        </div>
      </div>
    </Panel>
  );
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
          color: "#1F1F1F",
          textColor: "#EDEDED",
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
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = "copy";
        }}
        onDrop={handleDrop}
        connectionMode={ConnectionMode.Strict}
        defaultEdgeOptions={defaultEdgeOptions}
        isValidConnection={(connection) =>
          connection.source !== connection.target
        }
        elevateEdgesOnSelect
        fitView
        style={{ width: "100%", height: "100%", background: "#0a0a0a" }}
      >
        <CanvasViewportBridge register={registerViewportConverter} />
        <CanvasControls />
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
