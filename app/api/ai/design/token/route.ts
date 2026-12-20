import { auth } from "@clerk/nextjs/server";
import { auth as triggerAuth } from "@trigger.dev/sdk";

import { prisma } from "@/lib/prisma";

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

  const runId = "runId" in body ? body.runId : undefined;
  if (typeof runId !== "string" || !runId) {
    return Response.json({ error: "runId must be a non-empty string" }, { status: 400 });
  }

  const run = await prisma.taskRun.findUnique({
    where: { runId },
  });

  if (!run) {
    return Response.json({ error: "Task run not found" }, { status: 404 });
  }
  if (run.userId !== userId) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const token = await triggerAuth.createPublicToken({
    scopes: {
      read: {
        runs: [runId],
      },
    },
  });

  return Response.json({ token });
}
