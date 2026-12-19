"use client";

import { PanelLeftClose, PanelLeftOpen, PanelRightOpen } from "lucide-react";
import { UserButton } from "@clerk/nextjs";

import { Button } from "@/components/ui/button";

interface EditorNavbarProps {
  isSidebarOpen: boolean;
  onSidebarToggle: () => void;
  projectName?: string;
  onAiToggle?: () => void;
  isAiOpen?: boolean;
  onShare?: () => void;
}

export function EditorNavbar({
  isSidebarOpen,
  onSidebarToggle,
  projectName,
  onAiToggle,
  isAiOpen,
  onShare,
}: EditorNavbarProps) {
  const SidebarIcon = isSidebarOpen ? PanelLeftClose : PanelLeftOpen;

  return (
    <header className="fixed inset-x-0 top-0 z-40 h-14 border-b border-border bg-background">
      <div className="grid h-full grid-cols-[1fr_auto_1fr] items-center gap-4 px-4">
        <div className="flex items-center">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={isSidebarOpen ? "Close projects sidebar" : "Open projects sidebar"}
            aria-expanded={isSidebarOpen}
            onClick={onSidebarToggle}
          >
            <SidebarIcon className="h-5 w-5" />
          </Button>
        </div>
        <div className="min-w-0 text-center">
          {projectName ? (
            <p className="truncate text-sm font-semibold">{projectName}</p>
          ) : null}
        </div>
        <div className="flex items-center justify-end gap-2">
          {projectName ? (
            <>
              <Button type="button" variant="outline" size="sm" onClick={onShare}>
                Share
              </Button>
              <Button
                type="button"
                variant={isAiOpen ? "secondary" : "ghost"}
                size="icon"
                aria-label={isAiOpen ? "Close AI sidebar" : "Open AI sidebar"}
                aria-expanded={isAiOpen}
                onClick={onAiToggle}
              >
                <PanelRightOpen className="h-5 w-5" />
              </Button>
            </>
          ) : null}
          <UserButton />
        </div>
      </div>
    </header>
  );
}
