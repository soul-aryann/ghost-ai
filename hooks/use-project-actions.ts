"use client"

import { useEffect, useMemo, useState } from "react"
import { usePathname, useRouter } from "next/navigation"

import type { EditorProject as ServerProject } from "@/lib/project-data"

const PROJECT_EVENTS_CHANNEL = "ghost-ai-project-events"

interface ProjectDeletedEvent {
  type: "project-deleted"
  projectId: string
}

export type ProjectAccess = "owned" | "shared"

export interface EditorProject {
  id: string
  name: string
  slug: string
  access: ProjectAccess
}

export type ProjectDialogType = "create" | "rename" | "delete" | null

export function createProjectSlug(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}

function shortUniqueSuffix() {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 6)
}

export function useProjectActions(
  ownedProjects: ServerProject[],
  sharedProjects: ServerProject[],
) {
  const router = useRouter()
  const pathname = usePathname()
  const [projects, setProjects] = useState<EditorProject[]>([
    ...ownedProjects.map((project) => ({
      ...project,
      slug: createProjectSlug(project.name),
      access: "owned" as const,
    })),
    ...sharedProjects.map((project) => ({
      ...project,
      slug: createProjectSlug(project.name),
      access: "shared" as const,
    })),
  ])
  const [dialog, setDialog] = useState<ProjectDialogType>(null)
  const [projectName, setProjectName] = useState("")
  const [targetProjectId, setTargetProjectId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [roomSuffix, setRoomSuffix] = useState(shortUniqueSuffix)

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return

    const channel = new BroadcastChannel(PROJECT_EVENTS_CHANNEL)
    channel.onmessage = (event: MessageEvent<ProjectDeletedEvent>) => {
      if (event.data?.type !== "project-deleted") return
      setProjects((current) =>
        current.filter((project) => project.id !== event.data.projectId),
      )
    }

    return () => channel.close()
  }, [])

  const targetProject = useMemo(
    () => projects.find((project) => project.id === targetProjectId) ?? null,
    [projects, targetProjectId],
  )
  const roomId = useMemo(() => {
    const slug = createProjectSlug(projectName)
    return slug ? `${slug}-${roomSuffix}` : ""
  }, [projectName, roomSuffix])
  const slugPreview = useMemo(() => createProjectSlug(projectName), [projectName])

  function openCreateDialog() {
    setProjectName("")
    setRoomSuffix(shortUniqueSuffix())
    setTargetProjectId(null)
    setDialog("create")
  }

  function openRenameDialog(project: EditorProject) {
    setProjectName(project.name)
    setTargetProjectId(project.id)
    setDialog("rename")
  }

  function openDeleteDialog(project: EditorProject) {
    setProjectName(project.name)
    setTargetProjectId(project.id)
    setDialog("delete")
  }

  function closeDialog() {
    if (isLoading) return
    setDialog(null)
    setTargetProjectId(null)
  }

  async function submitDialog() {
    if (isLoading) return
    setIsLoading(true)

    try {
      if (dialog === "create" && projectName.trim()) {
        const name = projectName.trim()
        const id = roomId || `project-${roomSuffix}`
        const response = await fetch("/api/projects", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, name }),
        })
        if (!response.ok) throw new Error("Failed to create project")
        setProjects((current) => [
          ...current,
          { id, name, slug: createProjectSlug(name), access: "owned" },
        ])
        setDialog(null)
        setTargetProjectId(null)
        router.push(`/editor/${id}`)
        router.refresh()
        return
      }

      if (dialog === "rename" && targetProjectId && projectName.trim()) {
        const response = await fetch(`/api/projects/${encodeURIComponent(targetProjectId)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: projectName.trim() }),
        })
        if (!response.ok) throw new Error("Failed to rename project")
        setProjects((current) =>
          current.map((project) =>
            project.id === targetProjectId
              ? { ...project, name: projectName.trim(), slug: createProjectSlug(projectName) }
              : project,
          ),
        )
        setDialog(null)
        setTargetProjectId(null)
        router.refresh()
        return
      }

      if (dialog === "delete" && targetProjectId) {
        const response = await fetch(`/api/projects/${encodeURIComponent(targetProjectId)}`, {
          method: "DELETE",
        })
        if (!response.ok) throw new Error("Failed to delete project")
        setProjects((current) =>
          current.filter((project) => project.id !== targetProjectId),
        )
        if (typeof BroadcastChannel !== "undefined") {
          const channel = new BroadcastChannel(PROJECT_EVENTS_CHANNEL)
          channel.postMessage({
            type: "project-deleted",
            projectId: targetProjectId,
          } satisfies ProjectDeletedEvent)
          channel.close()
        }
        setDialog(null)
        setTargetProjectId(null)
        if (pathname === `/editor/${targetProjectId}`) {
          router.push("/editor")
        } else {
          router.refresh()
        }
      }
    } finally {
      setIsLoading(false)
    }
  }

  return {
    projects,
    dialog,
    projectName,
    setProjectName,
    targetProject,
    roomId,
    slugPreview,
    isLoading,
    openCreateDialog,
    openRenameDialog,
    openDeleteDialog,
    closeDialog,
    submitDialog,
  }
}

export type ProjectActionsState = ReturnType<typeof useProjectActions>
