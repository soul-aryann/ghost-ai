"use client"

import { Plus, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface ProjectSidebarProps {
  isOpen: boolean
  onClose: () => void
}

function EmptyProjectsState() {
  return (
    <div className="flex flex-1 items-center justify-center px-6 text-center text-sm text-muted-foreground">
      No projects yet
    </div>
  )
}

export function ProjectSidebar({ isOpen, onClose }: ProjectSidebarProps) {
  return (
    <>
      <button
        type="button"
        aria-label="Close projects sidebar"
        tabIndex={isOpen ? 0 : -1}
        className={`fixed inset-14 z-40 bg-black/40 transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
      />
      <aside
        aria-label="Projects"
        aria-hidden={!isOpen}
        inert={!isOpen}
        className={`fixed bottom-4 left-4 top-[4.5rem] z-50 flex w-[min(20rem,calc(100vw-2rem))] flex-col rounded-2xl border border-border bg-popover text-popover-foreground shadow-2xl transition-transform duration-300 ease-out ${
          isOpen ? "translate-x-0" : "-translate-x-[calc(100%+1rem)]"
        }`}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4">
          <h2 className="text-sm font-semibold">Projects</h2>
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Close projects sidebar" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <Tabs defaultValue="my-projects" className="flex min-h-0 flex-1 flex-col gap-4 p-4">
          <TabsList className="w-full">
            <TabsTrigger value="my-projects">My Projects</TabsTrigger>
            <TabsTrigger value="shared">Shared</TabsTrigger>
          </TabsList>
          <TabsContent value="my-projects" className="flex min-h-0 flex-1">
            <EmptyProjectsState />
          </TabsContent>
          <TabsContent value="shared" className="flex min-h-0 flex-1">
            <EmptyProjectsState />
          </TabsContent>
        </Tabs>

        <div className="shrink-0 border-t border-border p-4">
          <Button type="button" className="w-full">
            <Plus className="h-4 w-4" />
            New Project
          </Button>
        </div>
      </aside>
    </>
  )
}
