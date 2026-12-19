"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Copy, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

interface Collaborator {
  email: string;
  name: string | null;
  avatarUrl: string | null;
}

interface ShareDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  isOwner: boolean;
}

export function ShareDialog({
  open,
  onOpenChange,
  projectId,
  isOwner,
}: ShareDialogProps) {
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const loadCollaborators = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/projects/${projectId}/collaborators`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not load collaborators");
      setCollaborators(data.collaborators);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load collaborators");
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    if (!open) return;
    const timeout = window.setTimeout(() => void loadCollaborators(), 0);
    return () => window.clearTimeout(timeout);
  }, [open, loadCollaborators]);

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      const response = await fetch(`/api/projects/${projectId}/collaborators`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not invite collaborator");
      setEmail("");
      await loadCollaborators();
    } catch (inviteError) {
      setError(inviteError instanceof Error ? inviteError.message : "Could not invite collaborator");
    }
  }

  async function remove(collaboratorEmail: string) {
    setError("");
    try {
      const response = await fetch(
        `/api/projects/${projectId}/collaborators?email=${encodeURIComponent(collaboratorEmail)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error ?? "Could not remove collaborator");
      }
      await loadCollaborators();
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "Could not remove collaborator");
    }
  }

  async function copyLink() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Share project</DialogTitle>
          <DialogDescription>
            Manage access to this project.
          </DialogDescription>
        </DialogHeader>

        {isOwner ? (
          <form onSubmit={invite} className="flex gap-2">
            <Input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Collaborator email"
              required
            />
            <Button type="submit" disabled={!email.trim()}>
              Invite
            </Button>
          </form>
        ) : null}

        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        <div className="max-h-64 space-y-2 overflow-y-auto">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading collaborators...</p>
          ) : collaborators.length ? (
            collaborators.map((collaborator) => (
              <div
                key={collaborator.email}
                className="flex items-center gap-3 rounded-lg border border-border p-2"
              >
                {collaborator.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={collaborator.avatarUrl}
                    alt=""
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs">
                    {(collaborator.name ?? collaborator.email).slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  {collaborator.name ? (
                    <p className="truncate text-sm font-medium">{collaborator.name}</p>
                  ) : null}
                  <p className="truncate text-xs text-muted-foreground">
                    {collaborator.email}
                  </p>
                </div>
                {isOwner ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove ${collaborator.email}`}
                    onClick={() => remove(collaborator.email)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                ) : null}
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">No collaborators yet.</p>
          )}
        </div>

        <Button type="button" variant="outline" onClick={copyLink}>
          <Copy className="h-4 w-4" />
          {copied ? "Copied!" : "Copy project link"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
