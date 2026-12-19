"use client"

import { Pencil, Plus, Trash2, X } from "lucide-react"
import Link from "next/link"

import { useProjectDialogsContext } from "@/components/editor/project-dialogs-provider"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface ProjectSidebarProps {
  isOpen: boolean
  onClose: () => void
  workspaceMode?: boolean
  currentRoomId?: string
}

function EmptyProjectsState() {
  return (
    <div className="flex flex-1 items-center justify-center px-6 text-center text-sm text-muted-foreground">
      No projects yet
    </div>
  )
}

export function ProjectSidebar({ isOpen, onClose, workspaceMode = false, currentRoomId }: ProjectSidebarProps) {
  const { projects, openCreateDialog, openRenameDialog, openDeleteDialog } = useProjectDialogsContext()
  const ownedProjects = projects.filter((project) => project.access === "owned")
  const sharedProjects = projects.filter((project) => project.access === "shared")

  return (
    <>
      {!workspaceMode ? (
        <button
          type="button"
          aria-label="Close projects sidebar"
          tabIndex={isOpen ? 0 : -1}
          className={`fixed inset-x-0 bottom-0 top-14 z-40 bg-black/40 transition-opacity duration-300 ${
            isOpen ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
          onClick={onClose}
        />
      ) : null}
      <aside
        aria-label="Projects"
        aria-hidden={!isOpen}
        inert={!isOpen}
        className={
          workspaceMode
            ? `fixed bottom-0 left-0 top-14 z-30 flex w-72 flex-col border-r border-border bg-popover text-popover-foreground transition-transform duration-300 ease-out ${
                isOpen ? "translate-x-0" : "-translate-x-full"
              }`
            : `fixed bottom-4 left-4 top-[4.5rem] z-50 flex w-[min(20rem,calc(100vw-2rem))] flex-col rounded-2xl border border-border bg-popover text-popover-foreground shadow-2xl transition-transform duration-300 ease-out ${
                isOpen ? "translate-x-0" : "-translate-x-[calc(100%+1rem)]"
              }`
        }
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
            {ownedProjects.length ? (
              <ul className="w-full space-y-1">
                {ownedProjects.map((project) => (
                  <li key={project.id} className={`flex items-center gap-2 rounded-xl px-2 py-2 hover:bg-muted/60 ${currentRoomId === project.id ? "bg-muted ring-1 ring-border" : ""}`}>
                    <Link href={`/editor/${project.id}`} className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{project.name}</p>
                      <p className="truncate text-xs text-muted-foreground">/{project.slug}</p>
                    </Link>
                    <Button type="button" variant="ghost" size="icon-sm" aria-label={`Rename ${project.name}`} onClick={() => openRenameDialog(project)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon-sm" aria-label={`Delete ${project.name}`} onClick={() => openDeleteDialog(project)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : <EmptyProjectsState />}
          </TabsContent>
          <TabsContent value="shared" className="flex min-h-0 flex-1">
            {sharedProjects.length ? (
              <ul className="w-full space-y-1">
                {sharedProjects.map((project) => (
                  <li key={project.id} className={`rounded-xl px-2 py-2 hover:bg-muted/60 ${currentRoomId === project.id ? "bg-muted ring-1 ring-border" : ""}`}>
                    <Link href={`/editor/${project.id}`}>
                      <p className="truncate text-sm font-medium">{project.name}</p>
                      <p className="truncate text-xs text-muted-foreground">Shared with you</p>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <EmptyProjectsState />}
          </TabsContent>
        </Tabs>

        <div className="shrink-0 border-t border-border p-4">
          <Button type="button" className="w-full" onClick={openCreateDialog}>
            <Plus className="h-4 w-4" />
            New Project
          </Button>
        </div>
      </aside>
    </>
  )
}
