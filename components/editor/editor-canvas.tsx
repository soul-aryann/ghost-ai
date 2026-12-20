"use client";

import "@xyflow/react/dist/style.css";

import {
  Component,
  type DragEvent,
  type ErrorInfo,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  MarkerType,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  useNodes,
  useEdges,
  type EdgeTypes,
  type NodeTypes,
} from "@xyflow/react";
import {
  ClientSideSuspense,
  LiveblocksProvider,
  RoomProvider,
  useOthers,
  useCanRedo,
  useCanUndo,
  useRedo,
  useUndo,
  useUpdateMyPresence,
  useEventListener,
} from "@liveblocks/react";
import { useUser, UserButton } from "@clerk/nextjs";
import { useLiveblocksFlow } from "@liveblocks/react-flow";
import {
  LoaderCircle,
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
import {
  useCanvasAutosave,
  type CanvasSaveStatus,
} from "@/hooks/useCanvasAutosave";
import type {
  CanvasEdge,
  CanvasNode,
  CanvasNodeShape,
} from "@/types/canvas";

interface EditorCanvasProps {
  roomId: string;
  onSaveStatusChange?: (status: CanvasSaveStatus) => void;
  onSaveRequestChange?: (save?: () => void) => void;
}

const noopSaveStatusChange = (status: CanvasSaveStatus) => void status;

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

function initials(name: string) {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?"
  );
}

function uniqueCollaborators<T extends { id: string; connectionId: number }>(
  others: readonly T[],
  currentUserId?: string,
) {
  const seen = new Set<string>();

  return others.filter((other) => {
    if (other.id === currentUserId) return false;

    const identity = other.id ? `user:${other.id}` : `connection:${other.connectionId}`;
    if (seen.has(identity)) return false;

    seen.add(identity);
    return true;
  });
}

function CollaboratorAvatars() {
  const { user } = useUser();
  const others = useOthers();
  const collaborators = uniqueCollaborators(others, user?.id);

  return (
    <div className="pointer-events-none absolute right-4 top-4 z-30 flex items-center">
      {collaborators.length > 0 ? (
        <>
          <div className="flex items-center -space-x-2">
            {collaborators.slice(0, 5).map((other) => (
              <div
                key={other.id ? `user:${other.id}` : `connection:${other.connectionId}`}
                title={other.info?.name}
                className="flex size-8 items-center justify-center overflow-hidden rounded-full border-2 border-[#0a0a0a] bg-[#27272a] text-xs font-semibold text-white ring-1 ring-white/20"
              >
                {other.info?.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={other.info.avatar}
                    alt=""
                    className="size-full object-cover"
                  />
                ) : (
                  initials(other.info?.name || "Collaborator")
                )}
              </div>
            ))}
            {collaborators.length > 5 ? (
              <div className="flex size-8 items-center justify-center rounded-full border-2 border-[#0a0a0a] bg-[#27272a] text-xs font-semibold text-white ring-1 ring-white/20">
                +{collaborators.length - 5}
              </div>
            ) : null}
          </div>
          <div className="mx-2 h-7 w-px bg-white/20" />
        </>
      ) : null}
      <div className="flex size-8 items-center justify-center overflow-hidden rounded-full">
        <UserButton />
      </div>
    </div>
  );
}

function LiveCursorOverlay() {
  const others = useOthers();
  const { user } = useUser();
  const { flowToScreenPosition } = useReactFlow();
  const collaborators = uniqueCollaborators(
    others.filter((other) => other.presence.cursor),
    user?.id,
  );

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {collaborators
        .map((other) => {
          const cursor = other.presence.cursor;
          if (!cursor) return null;
          const position = flowToScreenPosition(cursor);
          const color = other.info?.cursorColor || "#60A5FA";
          return (
            <div
              key={other.id ? `user:${other.id}` : `connection:${other.connectionId}`}
              className="pointer-events-none fixed"
              style={{ left: position.x, top: position.y }}
            >
              <svg
                width="18"
                height="22"
                viewBox="0 0 18 22"
                className="-translate-x-[2px] -translate-y-[2px]"
              >
                <path
                  d="M2 2L15 12L8 13L5 20L2 2Z"
                  fill={color}
                  stroke="#09090b"
                  strokeWidth="1.5"
                />
              </svg>
              <span
                className="absolute left-4 top-4 whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-medium text-white"
                style={{ backgroundColor: color }}
              >
                {other.info?.name || "Collaborator"}
                {other.presence.thinking ? (
                  <LoaderCircle
                    aria-label="Thinking"
                    className="ml-1 inline size-3 animate-spin"
                  />
                ) : null}
              </span>
            </div>
          );
        })}
    </div>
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

function FlowCanvas({
  roomId,
  onSaveStatusChange,
  onSaveRequestChange,
}: {
  roomId: string;
  onSaveStatusChange: (status: CanvasSaveStatus) => void;
  onSaveRequestChange?: (save?: () => void) => void;
}) {
  const updatePresence = useUpdateMyPresence();
  const { nodes, edges, onNodesChange, onEdgesChange, onConnect, onDelete } =
    useLiveblocksFlow<CanvasNode, CanvasEdge>({
      nodes: { initial: [] },
      edges: { initial: [] },
      suspense: true,
    });
  const [canvasReady, setCanvasReady] = useState(false);
  const loadStarted = useRef(false);
  const canvasWrapperRef = useRef<HTMLDivElement>(null);
  const nodeCounter = useRef(0);
  const flowNodes = useNodes<CanvasNode>();
  const flowEdges = useEdges<CanvasEdge>();
  const screenToFlowPosition = useRef<
    ((position: { x: number; y: number }) => { x: number; y: number }) | null
  >(null);

  useEventListener(({ event }) => {
    if (event.type !== "design-canvas-update") return;

    for (const action of event.actions) {
      if (action.type === "add-node" && action.node) {
        onNodesChange([{ type: "add", item: action.node as unknown as CanvasNode }]);
      } else if (action.type === "move-node" && action.id && action.position) {
        onNodesChange([
          {
            type: "position",
            id: action.id,
            position: action.position,
          },
        ]);
      } else if (
        action.type === "resize-node" &&
        action.id &&
        typeof action.width === "number" &&
        typeof action.height === "number"
      ) {
        onNodesChange([
          {
            type: "dimensions",
            id: action.id,
            dimensions: {
              width: action.width,
              height: action.height,
            },
          },
        ]);
      } else if (action.type === "update-node-data" && action.id && action.data) {
        onNodesChange([
          {
            type: "replace",
            id: action.id,
            item: {
              ...flowNodes.find((node) => node.id === action.id),
              data: {
                ...flowNodes.find((node) => node.id === action.id)?.data,
                ...action.data,
              },
            } as CanvasNode,
          },
        ]);
      } else if (action.type === "delete-node" && action.id) {
        onNodesChange([{ type: "remove", id: action.id }]);
      } else if (action.type === "add-edge" && action.edge) {
        onEdgesChange([{ type: "add", item: action.edge as unknown as CanvasEdge }]);
      } else if (action.type === "delete-edge" && action.id) {
        onEdgesChange([{ type: "remove", id: action.id }]);
      }
    }
  });

  const registerViewportConverter = (
    converter: (position: { x: number; y: number }) => {
      x: number;
      y: number;
    },
  ) => {
    screenToFlowPosition.current = converter;
  };

  useEffect(() => {
    if (loadStarted.current) return;

    if (nodes.length > 0 || edges.length > 0) {
      loadStarted.current = true;
      queueMicrotask(() => setCanvasReady(true));
      return;
    }

    loadStarted.current = true;
    const loadCanvas = async () => {
      try {
        const response = await fetch(`/api/projects/${roomId}/canvas`);
        if (response.ok) {
          const saved = (await response.json()) as {
            nodes?: CanvasNode[];
            edges?: CanvasEdge[];
          };
          if (Array.isArray(saved.nodes)) {
            for (const node of saved.nodes) {
              onNodesChange([{ type: "add", item: node }]);
            }
          }
          if (Array.isArray(saved.edges)) {
            for (const edge of saved.edges) {
              onEdgesChange([{ type: "add", item: edge }]);
            }
          }
        }
      } catch {
        // An unavailable saved canvas should not prevent opening a new canvas.
      } finally {
        setCanvasReady(true);
      }
    };

    void loadCanvas();
  }, [edges.length, nodes.length, onEdgesChange, onNodesChange, roomId]);

  const { save } = useCanvasAutosave({
    projectId: roomId,
    nodes,
    edges,
    enabled: canvasReady,
    onStatusChange: onSaveStatusChange,
  });

  useEffect(() => {
    onSaveRequestChange?.(save);
    return () => onSaveRequestChange?.(undefined);
  }, [onSaveRequestChange, save]);

  useEffect(() => {
    const wrapper = canvasWrapperRef.current;
    if (!wrapper) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Delete" && event.key !== "Backspace") return;

      const target = event.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        (target instanceof HTMLElement &&
          (target.isContentEditable || target.closest("[contenteditable='true']")))
      ) {
        return;
      }

      const selectedNodes = flowNodes.filter((node) => node.selected);
      const selectedEdges = flowEdges.filter((edge) => edge.selected);
      if (selectedNodes.length === 0 && selectedEdges.length === 0) return;

      event.preventDefault();
      onDelete({ nodes: selectedNodes, edges: selectedEdges });
    };

    // React Flow handles keyboard events in child listeners. Capture the
    // event on the canvas wrapper so React Flow cannot prevent or stop it
    // before the collaborative delete handler runs.
    wrapper.addEventListener("keydown", handleKeyDown, true);
    return () => wrapper.removeEventListener("keydown", handleKeyDown, true);
  }, [flowEdges, flowNodes, onDelete]);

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
        dragOffset?: { x?: unknown; y?: unknown };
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
      const canvasRect = canvasWrapperRef.current?.getBoundingClientRect();
      if (!canvasRect) {
        return;
      }

      // React Flow converts the drop cursor (including the canvas rect and
      // viewport) independently, while node positions use the top-left corner.
      const flowPosition = screenToFlowPosition.current({
        x: event.clientX,
        y: event.clientY,
      });
      const position = {
        x: flowPosition.x - width / 2,
        y: flowPosition.y - height / 2,
      };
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

  const handleMouseMove = (event: MouseEvent) => {
    if (!screenToFlowPosition.current) return;
    updatePresence({
      cursor: screenToFlowPosition.current({ x: event.clientX, y: event.clientY }),
    });
  };

  return (
    <div
      ref={canvasWrapperRef}
      tabIndex={-1}
      className="relative h-full w-full overflow-hidden bg-[#0a0a0a]"
    >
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
        onMouseMove={handleMouseMove}
        onMouseLeave={() => updatePresence({ cursor: null })}
        connectionMode={ConnectionMode.Strict}
        defaultEdgeOptions={defaultEdgeOptions}
        isValidConnection={(connection) =>
          connection.source !== connection.target
        }
        elevateEdgesOnSelect
        deleteKeyCode={null}
        style={{ width: "100%", height: "100%", background: "#0a0a0a" }}
      >
        <CanvasViewportBridge register={registerViewportConverter} />
        <CanvasControls />
        <LiveCursorOverlay />
        <Background
          variant={BackgroundVariant.Dots}
          gap={24}
          size={1.5}
          bgColor="#0a0a0a"
          color="#3f3f46"
        />
      </ReactFlow>
      <CollaboratorAvatars />
      <ShapePanel />
    </div>
  );
}

export function EditorCanvas({
  roomId,
  onSaveStatusChange = noopSaveStatusChange,
  onSaveRequestChange,
}: EditorCanvasProps) {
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
          initialPresence={{ cursor: null, thinking: false }}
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
            <ReactFlowProvider>
              <FlowCanvas
                roomId={roomId}
                onSaveStatusChange={onSaveStatusChange}
                onSaveRequestChange={onSaveRequestChange}
              />
            </ReactFlowProvider>
          </ClientSideSuspense>
        </RoomProvider>
      </LiveblocksProvider>
    </LiveblocksErrorBoundary>
  );
}
