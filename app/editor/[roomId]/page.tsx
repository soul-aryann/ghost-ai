import { Suspense } from "react";
import { redirect } from "next/navigation";

import { AccessDenied } from "@/components/editor/access-denied";
import { WorkspaceShell } from "@/components/editor/workspace-shell";
import {
  getCurrentClerkIdentity,
  hasProjectAccess,
} from "@/lib/project-access";
import { prisma } from "@/lib/prisma";
import { getEditorProjectLists } from "@/lib/project-data";

interface WorkspacePageProps {
  params: Promise<{ roomId: string }>;
}

function WorkspaceLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <p className="text-sm text-muted-foreground">Loading workspace...</p>
    </div>
  );
}

async function WorkspaceContent({ params }: WorkspacePageProps) {
  const identity = await getCurrentClerkIdentity();
  if (!identity.userId) redirect("/sign-in");

  const { roomId } = await params;
  const [project, hasAccess] = await Promise.all([
    prisma.project.findUnique({
      where: { id: roomId },
      select: { id: true, name: true, ownerId: true },
    }),
    hasProjectAccess(roomId, identity),
  ]);

  if (!project || !hasAccess) return <AccessDenied />;

  const { ownedProjects, sharedProjects } = await getEditorProjectLists(
    identity.userId,
    identity.email,
  );

  return (
    <WorkspaceShell
      projectName={project.name}
      roomId={roomId}
      ownedProjects={ownedProjects}
      sharedProjects={sharedProjects}
      isOwner={project.ownerId === identity.userId}
    >
      <div className="flex h-full w-full items-center justify-center">
        <p className="text-sm text-neutral-400">
          Canvas workspace for {project.name}
        </p>
      </div>
    </WorkspaceShell>
  );
}

export default function WorkspacePage(props: WorkspacePageProps) {
  return (
    <Suspense fallback={<WorkspaceLoading />}>
      <WorkspaceContent params={props.params} />
    </Suspense>
  );
}
