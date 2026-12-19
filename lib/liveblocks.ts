import { Liveblocks } from "@liveblocks/node";

const CURSOR_COLORS = [
  "#F87171",
  "#FB923C",
  "#FACC15",
  "#4ADE80",
  "#2DD4BF",
  "#60A5FA",
  "#A78BFA",
  "#F472B6",
] as const;

const liveblocksGlobal = globalThis as typeof globalThis & {
  liveblocksClient?: Liveblocks;
};

export function getLiveblocksClient(): Liveblocks {
  if (liveblocksGlobal.liveblocksClient) {
    return liveblocksGlobal.liveblocksClient;
  }

  const secret = process.env.LIVEBLOCKS_SECRET_KEY;
  if (!secret) {
    throw new Error("LIVEBLOCKS_SECRET_KEY is not configured");
  }

  liveblocksGlobal.liveblocksClient = new Liveblocks({ secret });
  return liveblocksGlobal.liveblocksClient;
}

export function getCursorColor(userId: string): string {
  let hash = 0;
  for (let index = 0; index < userId.length; index += 1) {
    hash = (hash * 31 + userId.charCodeAt(index)) >>> 0;
  }

  return CURSOR_COLORS[hash % CURSOR_COLORS.length];
}
