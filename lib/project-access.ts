import { auth, currentUser } from "@clerk/nextjs/server";

import { prisma } from "@/lib/prisma";

export interface ClerkProjectIdentity {
  userId: string | null;
  email: string | null;
}

export async function getCurrentClerkIdentity(): Promise<ClerkProjectIdentity> {
  const { userId } = await auth();
  if (!userId) return { userId: null, email: null };

  const user = await currentUser();
  const email =
    user?.primaryEmailAddress?.emailAddress ??
    user?.emailAddresses.find(
      (address) => address.id === user.primaryEmailAddressId,
    )?.emailAddress ??
    null;

  return { userId, email };
}

export async function hasProjectAccess(
  projectId: string,
  identity: ClerkProjectIdentity,
): Promise<boolean> {
  if (!identity.userId) return false;

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { ownerId: true },
  });

  if (!project) return false;
  if (project.ownerId === identity.userId) return true;
  if (!identity.email) return false;

  const collaborator = await prisma.projectCollaborator.findFirst({
    where: { projectId, email: identity.email },
    select: { projectId: true },
  });
  return collaborator !== null;
}
