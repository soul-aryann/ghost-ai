import {
  getCurrentClerkIdentity,
  hasProjectAccess,
} from "@/lib/project-access";
import { prisma } from "@/lib/prisma";

interface ProjectSpecsRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  _request: Request,
  { params }: ProjectSpecsRouteContext,
) {
  const identity = await getCurrentClerkIdentity();
  if (!identity.userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: projectId } = await params;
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

  const specs = await prisma.projectSpec.findMany({
    where: { projectId },
    orderBy: { createdAt: "desc" },
    select: { id: true, filePath: true, createdAt: true },
  });

  return Response.json({
    specs: specs.map((spec) => {
      let filename = `${spec.id}.md`;
      try {
        filename =
          decodeURIComponent(new URL(spec.filePath).pathname.split("/").pop() || filename);
      } catch {
        filename =
          spec.filePath.split("/").pop()?.split("?")[0] || filename;
      }

      return {
        id: spec.id,
        createdAt: spec.createdAt,
        filename,
      };
    }),
  });
}
