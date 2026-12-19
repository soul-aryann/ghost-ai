import { auth } from "@clerk/nextjs/server";
import { clerkClient } from "@clerk/nextjs/server";

import { prisma } from "@/lib/prisma";
import { getCurrentClerkIdentity } from "@/lib/project-access";

interface CollaboratorsRouteContext {
  params: Promise<{ id: string }>;
}

async function getAuthorizedProject(
  projectId: string,
  userId: string,
  email: string | null,
) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true, ownerId: true },
  });

  if (!project) return null;
  if (project.ownerId === userId) return project;
  if (!email) return null;

  const collaborator = await prisma.projectCollaborator.findUnique({
    where: { projectId_email: { projectId, email } },
  });
  return collaborator ? project : null;
}

async function enrichCollaborators(
  emails: string[],
) {
  if (!emails.length) return [];

  try {
    const client = await clerkClient();
    const { data: users } = await client.users.getUserList({
      emailAddress: emails,
      limit: 100,
    });
    const usersByEmail = new Map(
      users.flatMap((user) =>
        user.emailAddresses.map((address) => [
          address.emailAddress.toLowerCase(),
          user,
        ] as const),
      ),
    );

    return emails.map((email) => {
      const user = usersByEmail.get(email.toLowerCase());
      const name = user
        ? [user.firstName, user.lastName].filter(Boolean).join(" ")
        : "";
      return {
        email,
        name: name || null,
        avatarUrl: user?.imageUrl ?? null,
      };
    });
  } catch {
    return emails.map((email) => ({ email, name: null, avatarUrl: null }));
  }
}

export async function GET(
  _request: Request,
  { params }: CollaboratorsRouteContext,
) {
  const { userId } = await auth();
  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const identity = await getCurrentClerkIdentity();
  const project = await getAuthorizedProject(id, userId, identity.email);
  if (!project) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const collaborators = await prisma.projectCollaborator.findMany({
    where: { projectId: id },
    orderBy: { createdAt: "asc" },
    select: { email: true },
  });

  return Response.json({
    collaborators: await enrichCollaborators(
      collaborators.map((collaborator) => collaborator.email),
    ),
  });
}

export async function POST(
  request: Request,
  { params }: CollaboratorsRouteContext,
) {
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

  if (
    typeof body !== "object" ||
    body === null ||
    !("email" in body) ||
    typeof body.email !== "string"
  ) {
    return Response.json({ error: "An email is required" }, { status: 400 });
  }

  const email = body.email.trim().toLowerCase();
  if (!email || !email.includes("@")) {
    return Response.json({ error: "A valid email is required" }, { status: 400 });
  }

  const { id } = await params;
  const project = await prisma.project.findUnique({
    where: { id },
    select: { id: true, ownerId: true },
  });
  if (!project) {
    return Response.json({ error: "Project not found" }, { status: 404 });
  }
  if (project.ownerId !== userId) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    await prisma.projectCollaborator.create({
      data: { projectId: id, email },
    });
  } catch {
    return Response.json(
      { error: "Collaborator already exists" },
      { status: 409 },
    );
  }

  return Response.json(
    { collaborator: (await enrichCollaborators([email]))[0] },
    { status: 201 },
  );
}

export async function DELETE(
  request: Request,
  { params }: CollaboratorsRouteContext,
) {
  const { userId } = await auth();
  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const email = new URL(request.url).searchParams.get("email")?.trim().toLowerCase();
  if (!email) {
    return Response.json({ error: "An email is required" }, { status: 400 });
  }

  const { id } = await params;
  const project = await prisma.project.findUnique({
    where: { id },
    select: { ownerId: true },
  });
  if (!project) {
    return Response.json({ error: "Project not found" }, { status: 404 });
  }
  if (project.ownerId !== userId) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.projectCollaborator.deleteMany({
    where: { projectId: id, email },
  });
  return new Response(null, { status: 204 });
}
