"use client";

import {
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";

import { AiSidebar } from "@/components/editor/ai-sidebar";
import { EditorNavbar } from "@/components/editor/editor-navbar";
import { ProjectDialogsProvider } from "@/components/editor/project-dialogs-provider";
import { ProjectSidebar } from "@/components/editor/project-sidebar";
import { ShareDialog } from "@/components/editor/share-dialog";
import type { CanvasSaveStatus } from "@/hooks/useCanvasAutosave";
import type { EditorProject } from "@/lib/project-data";

interface WorkspaceShellProps {
  children: ReactNode;
  projectName: string;
  roomId: string;
  ownedProjects: EditorProject[];
  sharedProjects: EditorProject[];
  isOwner: boolean;
}

export function WorkspaceShell({
  children,
  projectName,
  roomId,
  ownedProjects,
  sharedProjects,
  isOwner,
}: WorkspaceShellProps) {
  const router = useRouter();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<CanvasSaveStatus>("idle");
  const [manualSave, setManualSave] = useState<(() => void) | undefined>();
  const handleSaveStatusChange = useCallback((status: CanvasSaveStatus) => {
    setSaveStatus(status);
  }, []);
  const handleSaveRequestChange = useCallback((save?: () => void) => {
    setManualSave(() => save);
  }, []);

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;

    const channel = new BroadcastChannel("ghost-ai-project-events");
    channel.onmessage = (
      event: MessageEvent<{ type?: string; projectId?: string }>,
    ) => {
      if (
        event.data?.type === "project-deleted" &&
        event.data.projectId === roomId
      ) {
        router.replace("/editor");
      }
    };

    return () => channel.close();
  }, [roomId, router]);

  const canvasChild = isValidElement<{
    onSaveStatusChange?: (status: CanvasSaveStatus) => void;
    onSaveRequestChange?: (save?: () => void) => void;
  }>(children)
    ? cloneElement(children, {
        onSaveStatusChange: handleSaveStatusChange,
        onSaveRequestChange: handleSaveRequestChange,
      })
    : children;

  return (
    <ProjectDialogsProvider
      ownedProjects={ownedProjects}
      sharedProjects={sharedProjects}
    >
      <EditorNavbar
        isSidebarOpen={isSidebarOpen}
        onSidebarToggle={() => setIsSidebarOpen((open) => !open)}
        isWorkspace
        projectName={projectName}
        onAiToggle={() => {
          if (!isAiOpen) setIsSidebarOpen(false);
          setIsAiOpen((open) => !open);
        }}
        isAiOpen={isAiOpen}
        onShare={() => setIsShareOpen(true)}
        saveStatus={saveStatus}
        onSave={manualSave}
      />
      <ProjectSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        workspaceMode
        currentRoomId={roomId}
      />
      <main
        className={`fixed bottom-0 top-14 flex overflow-hidden bg-[#0a0a0a] transition-[left] ${
          isSidebarOpen ? "left-72" : "left-0"
        } right-0`}
      >
        <section className="relative flex min-w-0 flex-1 overflow-hidden bg-[#0a0a0a]">
          {canvasChild}
        </section>
      </main>
      <AiSidebar
        isOpen={isAiOpen}
        onClose={() => setIsAiOpen(false)}
        roomId={roomId}
      />
      <ShareDialog
        open={isShareOpen}
        onOpenChange={setIsShareOpen}
        projectId={roomId}
        isOwner={isOwner}
      />
    </ProjectDialogsProvider>
  );
}
