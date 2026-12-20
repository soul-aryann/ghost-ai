import { get } from "@vercel/blob";

import {
  getCurrentClerkIdentity,
  hasProjectAccess,
} from "@/lib/project-access";
import { prisma } from "@/lib/prisma";

interface SpecDownloadRouteContext {
  params: Promise<{ id: string; specId: string }>;
}

export async function GET(
  _request: Request,
  { params }: SpecDownloadRouteContext,
) {
  const identity = await getCurrentClerkIdentity();
  if (!identity.userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: projectId, specId } = await params;
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true },
  });
  if (!project) {
    return Response.json({ error: "Project not found" }, { status: 404 });
  }

  if (!(await hasProjectAccess(projectId, identity))) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const spec = await prisma.projectSpec.findFirst({
    where: { id: specId, projectId },
    select: { id: true, filePath: true },
  });
  if (!spec) {
    return Response.json({ error: "Spec not found" }, { status: 404 });
  }

  try {
    const blob = await get(spec.filePath, { access: "private" });
    if (!blob || blob.statusCode !== 200) {
      return Response.json(
        { error: "Saved spec could not be loaded" },
        { status: 502 },
      );
    }

    return new Response(blob.stream, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="${projectId}-${spec.id}.md"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return Response.json(
      { error: "Saved spec could not be loaded" },
      { status: 502 },
    );
  }
}
