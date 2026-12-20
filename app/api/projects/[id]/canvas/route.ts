import { get, put } from "@vercel/blob";

import {
  getCurrentClerkIdentity,
  hasProjectAccess,
} from "@/lib/project-access";
import { prisma } from "@/lib/prisma";

interface CanvasRouteContext {
  params: Promise<{ id: string }>;
}

export async function PUT(request: Request, { params }: CanvasRouteContext) {
  const identity = await getCurrentClerkIdentity();
  if (!identity.userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: projectId } = await params;
  if (!(await hasProjectAccess(projectId, identity))) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  let canvas: unknown;
  try {
    canvas = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (
    typeof canvas !== "object" ||
    canvas === null ||
    !("nodes" in canvas) ||
    !("edges" in canvas)
  ) {
    return Response.json(
      { error: "Canvas state must contain nodes and edges" },
      { status: 400 },
    );
  }

  const blob = await put(`projects/${projectId}/canvas.json`, JSON.stringify(canvas), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
  });

  await prisma.project.update({
    where: { id: projectId },
    data: { canvasJsonPath: blob.url },
  });

  return Response.json({ url: blob.url });
}

export async function GET(_request: Request, { params }: CanvasRouteContext) {
  const identity = await getCurrentClerkIdentity();
  if (!identity.userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: projectId } = await params;
  if (!(await hasProjectAccess(projectId, identity))) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { canvasJsonPath: true },
  });

  if (!project?.canvasJsonPath) {
    return Response.json({ error: "Canvas not found" }, { status: 404 });
  }

  const blob = await get(project.canvasJsonPath, { access: "private" });
  if (!blob || blob.statusCode !== 200) {
    return Response.json(
      { error: "Saved canvas could not be loaded" },
      { status: 502 },
    );
  }

  const canvas = await new Response(blob.stream).json();
  return Response.json(canvas);
}
