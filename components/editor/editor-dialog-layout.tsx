import type { ReactNode } from "react"

interface EditorDialogLayoutProps {
  title: ReactNode
  description?: ReactNode
  children?: ReactNode
  footerActions?: ReactNode
}

/** Shared visual structure for future editor dialogs; this does not open a dialog. */
export function EditorDialogLayout({
  title,
  description,
  children,
  footerActions,
}: EditorDialogLayoutProps) {
  return (
    <section className="w-full rounded-3xl border border-border bg-popover text-popover-foreground shadow-2xl">
      <header className="space-y-2 p-6">
        <h2 className="text-lg font-semibold">{title}</h2>
        {description ? (
          <p className="text-sm text-muted-foreground">{description}</p>
        ) : null}
      </header>
      {children ? <div className="px-6 pb-6">{children}</div> : null}
      {footerActions ? (
        <footer className="flex flex-col-reverse gap-2 rounded-b-3xl border-t border-border bg-muted/50 p-4 sm:flex-row sm:justify-end">
          {footerActions}
        </footer>
      ) : null}
    </section>
  )
}
