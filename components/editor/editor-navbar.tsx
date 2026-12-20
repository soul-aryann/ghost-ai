"use client";

import { useEffect, useState } from "react";
import { PanelLeftClose, PanelLeftOpen, Sparkles } from "lucide-react";
import { UserButton } from "@clerk/nextjs";

import { Button } from "@/components/ui/button";
import type { CanvasSaveStatus } from "@/hooks/useCanvasAutosave";

function SaveButton({
  status,
  onSave,
}: {
  status: CanvasSaveStatus;
  onSave?: () => void;
}) {
  const [showFeedback, setShowFeedback] = useState(true);

  useEffect(() => {
    if (status !== "saved" && status !== "error") return;

    const timer = window.setTimeout(() => setShowFeedback(false), 1200);
    return () => window.clearTimeout(timer);
  }, [status]);

  const label =
    !showFeedback || status === "idle"
      ? "Save"
      : status === "saving"
        ? "Saving..."
        : status === "error"
          ? "Error"
          : "Saved";

  return (
    <Button type="button" variant="outline" size="sm" onClick={onSave}>
      {label}
    </Button>
  );
}

interface EditorNavbarProps {
  isSidebarOpen: boolean;
  onSidebarToggle: () => void;
  isWorkspace?: boolean;
  projectName?: string;
  onAiToggle?: () => void;
  isAiOpen?: boolean;
  onShare?: () => void;
  saveStatus?: CanvasSaveStatus;
  onSave?: () => void;
}

export function EditorNavbar({
  isSidebarOpen,
  onSidebarToggle,
  isWorkspace = false,
  projectName,
  onAiToggle,
  isAiOpen,
  onShare,
  saveStatus = "idle",
  onSave,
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
          {isWorkspace ? (
            <>
              <SaveButton key={saveStatus} status={saveStatus} onSave={onSave} />
              <Button type="button" variant="outline" size="sm" onClick={onShare}>
                Share
              </Button>
              <Button
                type="button"
                variant={isAiOpen ? "secondary" : "ghost"}
                size="sm"
                aria-label={isAiOpen ? "Close AI workspace" : "Open AI workspace"}
                aria-expanded={isAiOpen}
                onClick={onAiToggle}
              >
                <Sparkles className="h-4 w-4" />
                AI
              </Button>
            </>
          ) : null}
          {!isWorkspace ? <UserButton /> : null}
        </div>
      </div>
    </header>
  );
}
