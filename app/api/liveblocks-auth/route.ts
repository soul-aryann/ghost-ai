import { auth, currentUser } from "@clerk/nextjs/server";

import { getCurrentClerkIdentity, hasProjectAccess } from "@/lib/project-access";
import { getCursorColor, getLiveblocksClient } from "@/lib/liveblocks";

interface AuthBody {
  room?: unknown;
  roomId?: unknown;
  projectId?: unknown;
}

export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: AuthBody;
  try {
    body = (await request.json()) as AuthBody;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const roomId =
    typeof body.room === "string"
      ? body.room
      : typeof body.roomId === "string"
        ? body.roomId
        : typeof body.projectId === "string"
          ? body.projectId
          : null;

  if (!roomId) {
    return Response.json({ error: "A room ID is required" }, { status: 400 });
  }

  const identity = await getCurrentClerkIdentity();
  if (!(await hasProjectAccess(roomId, identity))) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const clerkUser = await currentUser();
  const name =
    clerkUser?.fullName ||
    [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(" ") ||
    clerkUser?.username ||
    userId;
  const avatar = clerkUser?.imageUrl || "";
  const cursorColor = getCursorColor(userId);

  try {
    const liveblocks = getLiveblocksClient();
    await liveblocks.getOrCreateRoom(roomId, { defaultAccesses: [] });

    const session = liveblocks.prepareSession(userId, {
      userInfo: {
        name,
        avatar,
        cursorColor,
      },
    });
    session.allow(roomId, ["room:write"]);

    const { status, body: token } = await session.authorize();
    return new Response(token, {
      status,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Liveblocks authentication failed", error);
    return Response.json(
      { error: "Liveblocks authentication failed" },
      { status: 500 },
    );
  }
}
