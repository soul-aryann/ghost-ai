import { prisma } from "@/lib/prisma";

export interface EditorProject {
  id: string;
  name: string;
}

export interface EditorProjectLists {
  ownedProjects: EditorProject[];
  sharedProjects: EditorProject[];
}

export async function getEditorProjectLists(
  userId: string,
  emailAddress: string | null,
): Promise<EditorProjectLists> {
  const [ownedProjects, sharedProjects] = await Promise.all([
    prisma.project.findMany({
      where: { ownerId: userId },
      select: { id: true, name: true },
      orderBy: { updatedAt: "desc" },
    }),
    emailAddress
      ? prisma.project.findMany({
          where: {
            ownerId: { not: userId },
            collaborators: { some: { email: emailAddress } },
          },
          select: { id: true, name: true },
          orderBy: { updatedAt: "desc" },
        })
      : Promise.resolve([]),
  ]);

  return { ownedProjects, sharedProjects };
}
