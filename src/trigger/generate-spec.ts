import { createGoogle } from "@ai-sdk/google";
import { logger, metadata, task } from "@trigger.dev/sdk";
import { put } from "@vercel/blob";
import { generateText } from "ai";
import { z } from "zod";

import { getLiveblocksClient } from "@/lib/liveblocks";
import { prisma } from "@/lib/prisma";

const specPayloadSchema = z.object({
  projectId: z.string().trim().min(1),
  roomId: z.string().trim().min(1),
  chatHistory: z.array(z.unknown()),
  nodes: z.array(z.unknown()),
  edges: z.array(z.unknown()),
});

export const generateSpec = task({
  id: "generate-spec",
  retry: {
    maxAttempts: 3,
    factor: 2,
  },
  maxDuration: 300,
  run: async (payload: {
    projectId: string;
    roomId: string;
    chatHistory: unknown[];
    nodes: unknown[];
    edges: unknown[];
  }) => {
    const input = specPayloadSchema.parse(payload);
    const googleApiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

    if (!googleApiKey) {
      throw new Error(
        "GOOGLE_GENERATIVE_AI_API_KEY is not available to the Trigger.dev task",
      );
    }

    const liveblocks = getLiveblocksClient();
    const publishStatus = async (
      status: "start" | "processing" | "complete" | "error",
      message: string,
    ) => {
      metadata.set("status", status);
      metadata.set("statusMessage", message);
      await liveblocks.broadcastEvent(input.roomId, {
        type: "spec-status",
        status,
        message,
      });

      try {
        try {
          await liveblocks.getFeed({
            roomId: input.roomId,
            feedId: "ai-status-feed",
          });
        } catch {
          await liveblocks.createFeed({
            roomId: input.roomId,
            feedId: "ai-status-feed",
            metadata: { name: "AI status" },
          });
        }
        await liveblocks.createFeedMessage({
          roomId: input.roomId,
          feedId: "ai-status-feed",
          data: { text: message },
        });
      } catch (error) {
        logger.warn("Unable to publish spec status to the AI feed", {
          error: error instanceof Error ? error.message : "Unknown feed error",
        });
      }
    };

    try {
      await publishStatus("start", "Ghost AI started generating the technical specification.");
      await publishStatus(
        "processing",
        "Analyzing the canvas and chat context.",
      );

      const google = createGoogle({ apiKey: googleApiKey });
      const prompt = `You are a senior software architect. Generate a complete technical specification in Markdown for the project.

Use the chat context and canvas graph below. The spec should include:
- Overview
- Goals and non-goals
- Requirements
- Architecture
- Components
- Data model
- API/service contracts
- User flows
- Security and privacy considerations
- Reliability and observability
- Testing strategy
- Deployment considerations
- Open questions

Return only the Markdown document, with no commentary or code fences.

Project ID: ${input.projectId}
Room ID: ${input.roomId}

Chat history:
${JSON.stringify(input.chatHistory, null, 2)}

Canvas nodes:
${JSON.stringify(input.nodes, null, 2)}

Canvas edges:
${JSON.stringify(input.edges, null, 2)}
`;

      logger.log("Generating technical specification", {
        roomId: input.roomId,
        nodeCount: input.nodes.length,
        edgeCount: input.edges.length,
      });

      const result = await generateText({
        model: google("gemini-3.5-flash-lite"),
        prompt,
      });

      if (!result.text.trim()) {
        throw new Error("Gemini returned an empty specification");
      }

      const blob = await put(
        `specs/${input.projectId}/${crypto.randomUUID()}.md`,
        result.text,
        {
          access: "private",
          addRandomSuffix: false,
          contentType: "text/markdown; charset=utf-8",
        },
      );

      await prisma.projectSpec.create({
        data: {
          projectId: input.projectId,
          filePath: blob.url,
        },
      });

      await publishStatus("complete", "Technical specification generation complete.");
      logger.log("Technical specification generated", {
        roomId: input.roomId,
        characters: result.text.length,
      });
      return result.text;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown spec generation error";
      logger.error("Spec generation failed", { error: message });
      await publishStatus("error", `Spec generation failed: ${message}`);
      throw error;
    }
  },
});
