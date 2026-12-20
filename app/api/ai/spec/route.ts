import { auth } from "@clerk/nextjs/server";
import { tasks } from "@trigger.dev/sdk";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { getCurrentClerkIdentity, hasProjectAccess } from "@/lib/project-access";
import type { generateSpec } from "@/src/trigger/generate-spec";

const specRequestSchema = z.object({
  roomId: z.string().trim().min(1),
  chatHistory: z.array(z.unknown()),
  nodes: z.array(z.unknown()),
  edges: z.array(z.unknown()),
});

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

  const parsed = specRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid request", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const identity = await getCurrentClerkIdentity();
  if (
    !identity.userId ||
    !(await hasProjectAccess(parsed.data.roomId, identity))
  ) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const project = await prisma.project.findUnique({
    where: { id: parsed.data.roomId },
    select: { id: true },
  });
  if (!project) {
    return Response.json({ error: "Project not found" }, { status: 404 });
  }

  const handle = await tasks.trigger<typeof generateSpec>("generate-spec", {
    projectId: project.id,
    roomId: parsed.data.roomId,
    chatHistory: parsed.data.chatHistory,
    nodes: parsed.data.nodes,
    edges: parsed.data.edges,
  });

  await prisma.taskRun.create({
    data: {
      runId: handle.id,
      projectId: project.id,
      userId,
    },
  });

  return Response.json({ runId: handle.id }, { status: 201 });
}
