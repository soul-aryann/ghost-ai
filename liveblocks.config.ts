import type { JsonObject } from "@liveblocks/core";
import type { AiChatFeedMessage, AiStatusFeedPayload } from "@/types/tasks";

export type DesignAgentAction = {
  type:
    | "add-node"
    | "move-node"
    | "resize-node"
    | "update-node-data"
    | "delete-node"
    | "add-edge"
    | "delete-edge";
  id?: string;
  node?: JsonObject;
  edge?: JsonObject;
  position?: { x: number; y: number };
  width?: number;
  height?: number;
  data?: JsonObject;
};

declare global {
  interface Liveblocks {
    Presence: {
      cursor: { x: number; y: number } | null;
      thinking: boolean;
    };

    Storage: {};

    UserMeta: {
      id: string;
      info: {
        name: string;
        avatar: string;
        cursorColor: string;
      };
    };

    RoomEvent:
      | {
          type: "design-status";
          message: string;
          phase: "start" | "processing" | "complete" | "error";
        }
      | {
          type: "design-canvas-update";
          actions: DesignAgentAction[];
        }
      | {
          type: "spec-status";
          status: "start" | "processing" | "complete" | "error";
          message: string;
        };

    FeedMessageData: AiStatusFeedPayload | AiChatFeedMessage;

    ThreadMetadata: {};

    RoomInfo: {};
  }
}

export {};
