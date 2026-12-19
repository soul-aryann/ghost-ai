"use client"

import { Plus } from "lucide-react"

import { useProjectDialogsContext } from "@/components/editor/project-dialogs-provider"
import { Button } from "@/components/ui/button"

export function EditorHome() {
  const { openCreateDialog } = useProjectDialogsContext()

  return (
    <section className="flex min-h-[calc(100vh-3.5rem)] flex-col items-center justify-center px-6 text-center">
      <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Create a project or open an existing one</h1>
      <p className="mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">Start a new architecture workspace, or choose a project from the sidebar.</p>
      <Button type="button" className="mt-6" onClick={openCreateDialog}>
        <Plus className="h-4 w-4" />
        New Project
      </Button>
    </section>
  )
}
