import { LockKeyhole } from "lucide-react";
import Link from "next/link";

export function AccessDenied() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="flex max-w-md flex-col items-center text-center">
        <div className="mb-5 rounded-full border border-border bg-muted p-4">
          <LockKeyhole className="h-6 w-6 text-muted-foreground" />
        </div>
        <h1 className="text-xl font-semibold">Access denied</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This project does not exist or you do not have permission to open it.
        </p>
        <Link
          href="/editor"
          className="mt-6 text-sm font-medium text-primary underline underline-offset-4"
        >
          Back to editor
        </Link>
      </div>
    </main>
  );
}
