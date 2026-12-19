"use client"

import { createContext, useContext, type FormEvent, type ReactNode } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import type { EditorProject as ServerProject } from "@/lib/project-data"
import { useProjectActions, type ProjectActionsState } from "@/hooks/use-project-actions"

const ProjectDialogsContext = createContext<ProjectActionsState | null>(null)

export function useProjectDialogsContext() {
  const context = useContext(ProjectDialogsContext)
  if (!context) throw new Error("useProjectDialogsContext requires ProjectDialogsProvider")
  return context
}

function ProjectDialogHost({ state }: { state: ProjectActionsState }) {
  const { dialog, projectName, setProjectName, targetProject, roomId, isLoading, closeDialog, submitDialog } = state

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    submitDialog()
  }

  return (
    <Dialog open={dialog !== null} onOpenChange={(open) => !open && closeDialog()}>
      <DialogContent className="rounded-3xl border border-border bg-popover p-6 sm:max-w-md">
        {dialog === "create" ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            <DialogHeader>
              <DialogTitle>Create project</DialogTitle>
              <DialogDescription>Name your new architecture workspace.</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <label htmlFor="create-project-name" className="text-sm font-medium">Project name</label>
              <Input id="create-project-name" autoFocus value={projectName} onChange={(event) => setProjectName(event.target.value)} placeholder="e.g. Payments Platform" required />
              <p className="text-sm text-muted-foreground">Room ID preview: <span className="font-mono text-foreground">{roomId || "project-name-xxxxxx"}</span></p>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeDialog} disabled={isLoading}>Cancel</Button>
              <Button type="submit" disabled={isLoading || !projectName.trim()}>{isLoading ? "Creating…" : "Create project"}</Button>
            </DialogFooter>
          </form>
        ) : null}

        {dialog === "rename" && targetProject ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            <DialogHeader>
              <DialogTitle>Rename project</DialogTitle>
              <DialogDescription>Update the name of “{targetProject.name}”.</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <label htmlFor="rename-project-name" className="text-sm font-medium">Project name</label>
              <Input id="rename-project-name" autoFocus value={projectName} onChange={(event) => setProjectName(event.target.value)} required />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeDialog} disabled={isLoading}>Cancel</Button>
              <Button type="submit" disabled={isLoading || !projectName.trim()}>{isLoading ? "Saving…" : "Save changes"}</Button>
            </DialogFooter>
          </form>
        ) : null}

        {dialog === "delete" && targetProject ? (
          <div className="space-y-6">
            <DialogHeader>
              <DialogTitle>Delete project?</DialogTitle>
              <DialogDescription>This will remove “{targetProject.name}” from your project list. This action cannot be undone.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeDialog} disabled={isLoading}>Cancel</Button>
              <Button type="button" variant="destructive" onClick={submitDialog} disabled={isLoading}>{isLoading ? "Deleting…" : "Delete project"}</Button>
            </DialogFooter>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

interface ProjectDialogsProviderProps {
  children: ReactNode
  ownedProjects: ServerProject[]
  sharedProjects: ServerProject[]
}

export function ProjectDialogsProvider({
  children,
  ownedProjects,
  sharedProjects,
}: ProjectDialogsProviderProps) {
  const state = useProjectActions(ownedProjects, sharedProjects)
  return (
    <ProjectDialogsContext.Provider value={state}>
      {children}
      <ProjectDialogHost state={state} />
    </ProjectDialogsContext.Provider>
  )
}
