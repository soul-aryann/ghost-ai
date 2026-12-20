import { z } from "zod";

export const aiChatFeedMessageSchema = z.object({
  sender: z.string().min(1),
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1),
  timestamp: z.string().datetime(),
});

export type AiChatFeedMessage = z.infer<typeof aiChatFeedMessageSchema>;

export function isAiChatFeedMessage(value: unknown): value is AiChatFeedMessage {
  return aiChatFeedMessageSchema.safeParse(value).success;
}

export type AiStatusFeedPayload = {
  text?: string;
};

export function isAiStatusFeedPayload(
  value: unknown,
): value is AiStatusFeedPayload {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const text = (value as Record<string, unknown>).text;
  return text === undefined || typeof text === "string";
}
