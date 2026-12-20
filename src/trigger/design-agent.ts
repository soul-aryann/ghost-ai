import { createGoogle } from "@ai-sdk/google";
import { logger, task } from "@trigger.dev/sdk";
import { generateObject, jsonSchema } from "ai";

import { getLiveblocksClient } from "@/lib/liveblocks";
import type { DesignAgentAction } from "@/liveblocks.config";

type CanvasSnapshot = {
  nodes?: Record<string, unknown>[];
  edges?: Record<string, unknown>[];
};

const shapes = ["rectangle", "diamond", "circle", "pill", "cylinder", "hexagon"];

const designSchema = jsonSchema<{
  actions: DesignAgentAction[];
}>({
  type: "object",
  additionalProperties: false,
  required: ["actions"],
  properties: {
    actions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: true,
        properties: {
          type: {
            type: "string",
            enum: [
              "add-node",
              "move-node",
              "resize-node",
              "update-node-data",
              "delete-node",
              "add-edge",
              "delete-edge",
            ],
          },
          id: { type: "string" },
          node: {
            type: "object",
            additionalProperties: true,
            required: ["id", "type", "position", "data", "style"],
            properties: {
              id: { type: "string" },
              type: { type: "string", const: "canvasNode" },
              position: {
                type: "object",
                required: ["x", "y"],
                properties: { x: { type: "number" }, y: { type: "number" } },
              },
              data: {
                type: "object",
                required: ["label", "color", "textColor", "shape"],
                properties: {
                  label: { type: "string" },
                  color: { type: "string" },
                  textColor: { type: "string" },
                  shape: { type: "string", enum: shapes },
                },
              },
              style: {
                type: "object",
                required: ["width", "height"],
                properties: { width: { type: "number" }, height: { type: "number" } },
              },
            },
          },
          edge: {
            type: "object",
            additionalProperties: true,
            required: ["id", "type", "source", "target"],
            properties: {
              id: { type: "string" },
              type: { type: "string", const: "canvasEdge" },
              source: { type: "string" },
              target: { type: "string" },
              data: {
                type: "object",
                properties: { label: { type: "string" } },
              },
            },
          },
          position: {
            type: "object",
            properties: {
              x: { type: "number" },
              y: { type: "number" },
            },
          },
          width: { type: "number" },
          height: { type: "number" },
          data: { type: "object" },
        },
        required: ["type"],
      },
    },
  },
});

const palette = ["#1F1F1F", "#10233D", "#2E1938", "#331B00", "#3C1618", "#3A1726", "#0F2E18", "#062822"];

export const designAgent = task({
  id: "design-agent",
  maxDuration: 300,
  run: async (payload: {
    prompt: string;
    roomId?: string;
    roomID?: string;
    canvas?: CanvasSnapshot;
  }) => {
    const prompt = payload.prompt?.trim();
    const roomId = payload.roomId?.trim() || payload.roomID?.trim();
    const googleApiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

    if (!prompt) {
      throw new Error("prompt must be a non-empty string");
    }
    if (!roomId) {
      throw new Error("roomId must be a non-empty string");
    }
    if (!googleApiKey) {
      throw new Error(
        "GOOGLE_GENERATIVE_AI_API_KEY is not available to the Trigger.dev task",
      );
    }

    const google = createGoogle({ apiKey: googleApiKey });
    const liveblocks = getLiveblocksClient();
    const setThinking = (
      thinking: boolean,
      cursor: { x: number; y: number } | null = null,
    ) =>
      liveblocks.setPresence(roomId, {
        userId: "ghost-ai-agent",
        data: { cursor, thinking },
        userInfo: {
          name: "Ghost AI",
          color: "#A78BFA",
          avatar: "",
        },
        ttl: 120,
      });
    const status = async (
      message: string,
      phase: "start" | "processing" | "complete" | "error",
    ) => {
      await liveblocks.broadcastEvent(roomId, {
        type: "design-status",
        message,
        phase,
      });
      try {
        try {
          await liveblocks.getFeed({ roomId, feedId: "ai-status-feed" });
        } catch {
          await liveblocks.createFeed({
            roomId,
            feedId: "ai-status-feed",
            metadata: { name: "AI status" },
          });
        }
        await liveblocks.createFeedMessage({
          roomId,
          feedId: "ai-status-feed",
          data: { text: message },
        });
      } catch (error) {
        logger.warn("Unable to publish design status to the AI feed", {
          error: error instanceof Error ? error.message : "Unknown feed error",
        });
      }
    };

    try {
      await setThinking(true, { x: 120, y: 120 });
      await status("Ghost AI started working on the design.", "start");
      await status("Interpreting your prompt and planning the architecture.", "processing");

      const modelAbortController = new AbortController();
      const modelTimeout = setTimeout(() => modelAbortController.abort(), 180_000);

      let object;
      try {
        logger.log("Design agent requesting generated actions");
        const architecturePrompt = `You are an architecture canvas agent. Interpret the request and return collaborative canvas actions.
Use only these node shapes: ${shapes.join(", ")}.
Use only these node background colors: ${palette.join(", ")}, and choose readable text colors.
Keep nodes spaced at least 240px horizontally and 180px vertically. Prefer a left-to-right layout.
Canvas node objects use: id, type ("canvasNode"), position {x,y}, data {label,color,textColor,shape}, style {width,height}.
Edges use: id, type ("canvasEdge"), source, target, and data {label}.
Support add-node, move-node, resize-node, update-node-data, delete-node, add-edge, and delete-edge.
For existing nodes use move/update/delete actions instead of replacing them unnecessarily.
Return at least one add-node action and a non-empty actions array for this request.
Request: ${prompt}
Current canvas: ${JSON.stringify(payload.canvas ?? { nodes: [], edges: [] })}`;
        ({ object } = await generateObject({
          model: google("gemini-3.8-flash"),
          schema: designSchema,
          abortSignal: modelAbortController.signal,
          prompt: architecturePrompt,
        }));
        logger.log("Design agent received generated actions", { actions: object.actions.length });

        if (object.actions.length === 0) {
          logger.warn("Design agent received no actions; retrying with stricter instructions");
          ({ object } = await generateObject({
            model: google("gemini-3.8-flash"),
            schema: designSchema,
            abortSignal: modelAbortController.signal,
            prompt: `${architecturePrompt}\n\nIMPORTANT: The actions array must not be empty. Return concrete add-node and add-edge actions that implement the request.`,
          }));
          logger.log("Design agent retry received actions", { actions: object.actions.length });
        }
      } finally {
        clearTimeout(modelTimeout);
      }

      const actions = object.actions.filter((action) => {
        if (action.type === "add-node") {
          const node = action.node as Record<string, unknown> | undefined;
          const data = node?.data as Record<string, unknown> | undefined;
          const position = node?.position as Record<string, unknown> | undefined;
          const style = node?.style as Record<string, unknown> | undefined;
          return (
            typeof node?.id === "string" &&
            node.type === "canvasNode" &&
            typeof position?.x === "number" &&
            typeof position?.y === "number" &&
            typeof data?.label === "string" &&
            shapes.includes(String(data.shape)) &&
            palette.includes(String(data.color)) &&
            typeof style?.width === "number" &&
            typeof style?.height === "number"
          );
        }
        if (action.type === "add-edge") {
          const edge = action.edge as Record<string, unknown> | undefined;
          return (
            typeof edge?.id === "string" &&
            edge.type === "canvasEdge" &&
            typeof edge.source === "string" &&
            typeof edge.target === "string"
          );
        }
        return true;
      });

      if (!actions.some((action) => action.type === "add-node")) {
        const existingCanvasActions = actions.some((action) =>
          ["move-node", "resize-node", "update-node-data", "delete-node", "delete-edge"].includes(action.type),
        );
        if (!existingCanvasActions) {
          const fallbackNodes = [
            { id: "ghost-fallback-user", label: "Client", x: 80, y: 180, shape: "pill" },
            { id: "ghost-fallback-service", label: "Application", x: 420, y: 180, shape: "rectangle" },
            { id: "ghost-fallback-data", label: "Data", x: 760, y: 180, shape: "cylinder" },
          ] as const;
          actions.push(
            ...fallbackNodes.map((item) => ({
              type: "add-node" as const,
              node: {
                id: item.id,
                type: "canvasNode",
                position: { x: item.x, y: item.y },
                data: {
                  label: item.label,
                  color: "#10233D",
                  textColor: "#52A8FF",
                  shape: item.shape,
                },
                style: { width: 220, height: 100 },
              },
            })),
            {
              type: "add-edge" as const,
              edge: {
                id: "ghost-fallback-user-application",
                type: "canvasEdge",
                source: "ghost-fallback-user",
                target: "ghost-fallback-service",
                data: { label: "uses" },
              },
            },
            {
              type: "add-edge" as const,
              edge: {
                id: "ghost-fallback-application-data",
                type: "canvasEdge",
                source: "ghost-fallback-service",
                target: "ghost-fallback-data",
                data: { label: "reads/writes" },
              },
            },
          );
        }
      }
      logger.log("Design agent action counts", {
        generated: object.actions.length,
        usable: actions.length,
      });

      await status("Applying the generated design to the shared canvas.", "processing");
      await liveblocks.broadcastEvent(roomId, {
        type: "design-canvas-update",
        actions,
      });
      await status("Design complete.", "complete");
      await setThinking(false);
      logger.log("Design agent completed", { roomId, actions: actions.length });
      return { actions };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown design agent error";
      logger.error("Design agent failed", { error: message });
      await status(`Design failed: ${message}`, "error");
      await setThinking(false);
      throw error;
    }
  },
});
