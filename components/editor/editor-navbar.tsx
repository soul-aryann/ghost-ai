"use client"

import { PanelLeftClose, PanelLeftOpen } from "lucide-react"
import { UserButton } from "@clerk/nextjs"

import { Button } from "@/components/ui/button"

interface EditorNavbarProps {
  isSidebarOpen: boolean
  onSidebarToggle: () => void
}

export function EditorNavbar({
  isSidebarOpen,
  onSidebarToggle,
}: EditorNavbarProps) {
  const SidebarIcon = isSidebarOpen ? PanelLeftClose : PanelLeftOpen

  return (
    <header className="fixed inset-x-0 top-0 z-40 h-14 border-b border-border bg-background">
      <div className="grid h-full grid-cols-3 items-center px-4">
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
        <div className="flex justify-center" />
        <div className="flex justify-end">
          <UserButton />
        </div>
      </div>
    </header>
  )
}
