import { auth, currentUser } from "@clerk/nextjs/server";
import { Suspense } from "react";

import { EditorShell } from "@/components/editor/editor-shell";
import { getEditorProjectLists } from "@/lib/project-data";

interface WorkspacePageProps {
  params: Promise<{ id: string }>;
}

function WorkspaceLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <p className="text-sm text-muted-foreground">Loading workspace...</p>
    </div>
  );
}

async function WorkspaceContent({ params }: WorkspacePageProps) {
  const { userId } = await auth();
  if (!userId) return null;

  const { id } = await params;
  const user = await currentUser();
  const emailAddress =
    user?.primaryEmailAddress?.emailAddress ??
    user?.emailAddresses.find((email) => email.id === user.primaryEmailAddressId)?.emailAddress ??
    null;
  const { ownedProjects, sharedProjects } = await getEditorProjectLists(
    userId,
    emailAddress,
  );

  return (
    <EditorShell ownedProjects={ownedProjects} sharedProjects={sharedProjects}>
      <section className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center px-6">
        <p className="text-sm text-muted-foreground">Workspace: {id}</p>
      </section>
    </EditorShell>
  );
}

export default function WorkspacePage({ params }: WorkspacePageProps) {
  return (
    <Suspense fallback={<WorkspaceLoading />}>
      <WorkspaceContent params={params} />
    </Suspense>
  );
}
