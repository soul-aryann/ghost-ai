import { auth, currentUser } from "@clerk/nextjs/server";
import { Suspense } from "react";

import { EditorHome } from "@/components/editor/editor-home";
import { EditorShell } from "@/components/editor/editor-shell";
import { getEditorProjectLists } from "@/lib/project-data";

function EditorLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <p className="text-sm text-muted-foreground">Loading editor...</p>
    </div>
  );
}

async function EditorContent() {
  const { userId } = await auth();

  if (!userId) {
    return null;
  }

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
      <EditorHome />
    </EditorShell>
  );
}

export default function EditorPage() {
  return (
    <Suspense fallback={<EditorLoading />}>
      <EditorContent />
    </Suspense>
  );
}
