import { auth } from "@clerk/nextjs/server";
import { tasks } from "@trigger.dev/sdk";

import { prisma } from "@/lib/prisma";
import { getCurrentClerkIdentity, hasProjectAccess } from "@/lib/project-access";
import type { designAgent } from "@/src/trigger/design-agent";

export async function POST(request: Request) {
  const { userId } = await auth();

  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return Response.json({ error: "Request body must be an object" }, { status: 400 });
  }

  const prompt = "prompt" in body ? body.prompt : undefined;
  const roomId = "roomId" in body ? body.roomId : undefined;
  const projectId = "projectId" in body ? body.projectId : undefined;
  const canvas = "canvas" in body ? body.canvas : undefined;

  if (typeof prompt !== "string" || !prompt.trim()) {
    return Response.json({ error: "Prompt must be a non-empty string" }, { status: 400 });
  }
  if (typeof roomId !== "string" || !roomId) {
    return Response.json({ error: "roomId must be a non-empty string" }, { status: 400 });
  }
  if (typeof projectId !== "string" || !projectId) {
    return Response.json({ error: "projectId must be a non-empty string" }, { status: 400 });
  }

  const identity = await getCurrentClerkIdentity();
  if (!identity.userId || !(await hasProjectAccess(projectId, identity))) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const handle = await tasks.trigger<typeof designAgent>("design-agent", {
    prompt,
    roomId,
    ...(typeof canvas === "object" && canvas !== null
      ? { canvas: canvas as { nodes?: Record<string, unknown>[]; edges?: Record<string, unknown>[] } }
      : {}),
  });

  await prisma.taskRun.create({
    data: {
      runId: handle.id,
      projectId,
      userId,
    },
  });

  return Response.json({ runId: handle.id }, { status: 201 });
}
