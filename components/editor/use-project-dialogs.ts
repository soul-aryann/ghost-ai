"use client"

import { useMemo, useState } from "react"

export type ProjectAccess = "owned" | "shared"

export interface EditorProject {
  id: string
  name: string
  slug: string
  access: ProjectAccess
}

export type ProjectDialogType = "create" | "rename" | "delete" | null

const initialProjects: EditorProject[] = [
  { id: "project-api", name: "API Platform", slug: "api-platform", access: "owned" },
  { id: "project-events", name: "Event Architecture", slug: "event-architecture", access: "owned" },
  { id: "project-payments", name: "Payments System", slug: "payments-system", access: "shared" },
]

export function createProjectSlug(name: string) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
}

export function useProjectDialogs() {
  const [projects, setProjects] = useState(initialProjects)
  const [dialog, setDialog] = useState<ProjectDialogType>(null)
  const [projectName, setProjectName] = useState("")
  const [targetProjectId, setTargetProjectId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const targetProject = useMemo(
    () => projects.find((project) => project.id === targetProjectId) ?? null,
    [projects, targetProjectId]
  )
  const slugPreview = useMemo(() => createProjectSlug(projectName), [projectName])

  function openCreateDialog() {
    setProjectName("")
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

  function submitDialog() {
    if (isLoading) return
    setIsLoading(true)

    if (dialog === "create" && projectName.trim()) {
      const name = projectName.trim()
      setProjects((current) => [
        ...current,
        { id: `project-${crypto.randomUUID()}`, name, slug: createProjectSlug(name), access: "owned" },
      ])
    } else if (dialog === "rename" && targetProjectId && projectName.trim()) {
      const name = projectName.trim()
      setProjects((current) => current.map((project) =>
        project.id === targetProjectId ? { ...project, name, slug: createProjectSlug(name) } : project
      ))
    } else if (dialog === "delete" && targetProjectId) {
      setProjects((current) => current.filter((project) => project.id !== targetProjectId))
    }

    setIsLoading(false)
    setDialog(null)
    setTargetProjectId(null)
  }

  return {
    projects,
    dialog,
    projectName,
    setProjectName,
    targetProject,
    slugPreview,
    isLoading,
    openCreateDialog,
    openRenameDialog,
    openDeleteDialog,
    closeDialog,
    submitDialog,
  }
}

export type ProjectDialogsState = ReturnType<typeof useProjectDialogs>
