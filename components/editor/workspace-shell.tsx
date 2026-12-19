"use client";

import { useState, type ReactNode } from "react";
import { PanelRightClose, PanelRightOpen } from "lucide-react";

import { EditorNavbar } from "@/components/editor/editor-navbar";
import { ProjectDialogsProvider } from "@/components/editor/project-dialogs-provider";
import { ProjectSidebar } from "@/components/editor/project-sidebar";
import { ShareDialog } from "@/components/editor/share-dialog";
import { Button } from "@/components/ui/button";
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
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);

  return (
    <ProjectDialogsProvider
      ownedProjects={ownedProjects}
      sharedProjects={sharedProjects}
    >
      <EditorNavbar
        isSidebarOpen={isSidebarOpen}
        onSidebarToggle={() => setIsSidebarOpen((open) => !open)}
        projectName={projectName}
        onAiToggle={() => setIsAiOpen((open) => !open)}
        isAiOpen={isAiOpen}
        onShare={() => setIsShareOpen(true)}
      />
      <ProjectSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        workspaceMode
        currentRoomId={roomId}
      />
      <main
        className={`fixed bottom-0 top-14 flex overflow-hidden bg-[#0a0a0a] transition-[left,right] ${
          isSidebarOpen ? "left-72" : "left-0"
        } ${isAiOpen ? "right-72" : "right-0"}`}
      >
        <section className="relative flex min-w-0 flex-1 overflow-hidden bg-[#0a0a0a]">
          {children}
        </section>
        {isAiOpen ? (
          <aside
            aria-label="AI sidebar"
            className="w-72 shrink-0 border-l border-border bg-popover"
          >
            <div className="flex h-14 items-center justify-between border-b border-border px-4">
              <h2 className="text-sm font-semibold">AI</h2>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Close AI sidebar"
                onClick={() => setIsAiOpen(false)}
              >
                {isAiOpen ? (
                  <PanelRightClose className="h-4 w-4" />
                ) : (
                  <PanelRightOpen className="h-4 w-4" />
                )}
              </Button>
            </div>
          </aside>
        ) : null}
      </main>
      <ShareDialog
        open={isShareOpen}
        onOpenChange={setIsShareOpen}
        projectId={roomId}
        isOwner={isOwner}
      />
    </ProjectDialogsProvider>
  );
}
