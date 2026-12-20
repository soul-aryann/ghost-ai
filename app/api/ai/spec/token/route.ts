import { auth } from "@clerk/nextjs/server";
import { auth as triggerAuth } from "@trigger.dev/sdk";
import { z } from "zod";

import { prisma } from "@/lib/prisma";

const tokenRequestSchema = z.object({
  runId: z.string().trim().min(1),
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

  const parsed = tokenRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid request", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const run = await prisma.taskRun.findUnique({
    where: { runId: parsed.data.runId },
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
        runs: [run.runId],
      },
    },
    expirationTime: "1h",
  });

  return Response.json({ token });
}
