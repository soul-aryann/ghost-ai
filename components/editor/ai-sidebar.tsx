"use client";

import {
  FormEvent,
  KeyboardEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Bot, Download, FileText, LoaderCircle, Send, Sparkles, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { useRealtimeRun } from "@trigger.dev/react-hooks";
import {
  ClientSideSuspense,
  LiveblocksProvider,
  RoomProvider,
  useCreateFeed,
  useCreateFeedMessage,
  useFeedMessages,
  useFeeds,
  useOthers,
  useSelf,
} from "@liveblocks/react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { isAiChatFeedMessage, isAiStatusFeedPayload } from "@/types/tasks";

interface AiSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  roomId: string;
}

interface ProjectSpec {
  id: string;
  createdAt: string;
  filename: string;
}

const starterPrompts = [
  "Design an e-commerce backend",
  "Create a chat app architecture",
  "Build a CI/CD pipeline",
];

function friendlyRunError(error: unknown, fallback: string) {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "";

  if (
    /json\.parse|unexpected end of data|unexpected end of json/i.test(message)
  ) {
    return fallback;
  }

  return message || fallback;
}

function StatusListener({ onStatus }: { onStatus: (message: string) => void }) {
  const result = useFeedMessages("ai-status-feed");

  useEffect(() => {
    if (!("messages" in result)) return;

    const latest = [...(result.messages ?? [])].sort(
      (first, second) => second.createdAt - first.createdAt,
    )[0];
    if (isAiStatusFeedPayload(latest?.data) && latest.data.text) {
      onStatus(latest.data.text);
    }
  }, [onStatus, result]);

  return null;
}

function AiSidebarContent({
  isOpen,
  onClose,
  roomId,
}: AiSidebarProps) {
  const [input, setInput] = useState("");
  const [sendError, setSendError] = useState("");
  const [aiStatus, setAiStatus] = useState("");
  const [runId, setRunId] = useState("");
  const [publicToken, setPublicToken] = useState("");
  const [isRunActive, setIsRunActive] = useState(false);
  const [specRunId, setSpecRunId] = useState("");
  const [specPublicToken, setSpecPublicToken] = useState("");
  const [isSpecRunActive, setIsSpecRunActive] = useState(false);
  const [specRunError, setSpecRunError] = useState("");
  const [specs, setSpecs] = useState<ProjectSpec[]>([]);
  const [specsLoading, setSpecsLoading] = useState(false);
  const [specsError, setSpecsError] = useState("");
  const [selectedSpec, setSelectedSpec] = useState<ProjectSpec | null>(null);
  const [previewContent, setPreviewContent] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const completedRunId = useRef("");
  const others = useOthers();
  const me = useSelf();
  const createFeed = useCreateFeed();
  const createFeedMessage = useCreateFeedMessage();
  const feedsResult = useFeeds();
  const chatFeedResult = useFeedMessages("ai-chat");
  const feedCreationStarted = useRef(false);
  const isAiActive = others.some((other) => other.presence.thinking === true);

  const finishRun = useCallback(
    async (_run: unknown, error?: unknown) => {
      if (!runId || completedRunId.current === runId) return;
      completedRunId.current = runId;

      const runError =
        error && typeof error === "object" && "message" in error
          ? String((error as { message?: unknown }).message)
          : "";
      const finalMessage = runError
        ? friendlyRunError(runError, "Design run failed.")
        : "";
      try {
        await createFeedMessage("ai-chat", {
          sender: "Ghost AI",
          role: "assistant",
          content: finalMessage
            ? finalMessage === "Design run failed."
              ? finalMessage
              : `Design run failed: ${finalMessage}`
            : "Design run completed.",
          timestamp: new Date().toISOString(),
        });
      } catch {
        // The realtime run has finished even if the final chat update cannot be published.
      }
      setIsRunActive(false);
      setRunId("");
      setPublicToken("");
    },
    [createFeedMessage, runId],
  );

  useRealtimeRun(runId, {
    accessToken: publicToken,
    enabled: Boolean(runId && publicToken),
    skipColumns: ["payload", "output"],
    onComplete: finishRun,
  });

  const refreshSpecs = useCallback(async (signal?: AbortSignal) => {
    setSpecsLoading(true);
    setSpecsError("");
    try {
      const response = await fetch(`/api/projects/${roomId}/specs`, {
        signal,
      });
      const text = await response.text();
      let data: { specs?: ProjectSpec[]; error?: string } = {};
      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          throw new Error(
            response.ok
              ? "Specs service returned an invalid response."
              : `Specs service returned HTTP ${response.status}.`,
          );
        }
      }
      if (!response.ok) {
        throw new Error(data.error || "Unable to load specs.");
      }
      setSpecs(Array.isArray(data.specs) ? data.specs : []);
    } catch (error: unknown) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setSpecsError(
        error instanceof Error ? error.message : "Unable to load specs.",
      );
    } finally {
      setSpecsLoading(false);
    }
  }, [roomId]);

  const finishSpecRun = useCallback(
    (run: unknown, error?: unknown) => {
      if (!specRunId || completedRunId.current === `spec:${specRunId}`) return;
      completedRunId.current = `spec:${specRunId}`;
      const status =
        run && typeof run === "object" && "status" in run
          ? String((run as { status?: unknown }).status).toUpperCase()
          : "";
      const failedStatuses = new Set([
        "FAILED",
        "CRASHED",
        "CANCELED",
        "SYSTEM_FAILURE",
        "TIMED_OUT",
        "EXPIRED",
      ]);
      if (failedStatuses.has(status)) {
        setSpecRunError(
          `Spec generation failed (${status.toLowerCase().replaceAll("_", " ")}).`,
        );
      } else if (error) {
        setSpecRunError(friendlyRunError(error, "Spec generation failed."));
      } else {
        setSpecRunError("");
        void refreshSpecs();
      }
      setIsSpecRunActive(false);
      setSpecRunId("");
      setSpecPublicToken("");
    },
    [refreshSpecs, specRunId],
  );

  useRealtimeRun(specRunId, {
    accessToken: specPublicToken,
    enabled: Boolean(specRunId && specPublicToken),
    skipColumns: ["payload", "output"],
    onComplete: finishSpecRun,
  });

  const chatMessages =
    "messages" in chatFeedResult
      ? (chatFeedResult.messages ?? [])
          .filter((message) => isAiChatFeedMessage(message.data))
          .sort((first, second) => {
            const firstTimestamp =
              isAiChatFeedMessage(first.data) ? first.data.timestamp : "";
            const secondTimestamp =
              isAiChatFeedMessage(second.data) ? second.data.timestamp : "";
            return firstTimestamp.localeCompare(secondTimestamp);
          })
      : [];

  useEffect(() => {
    if (!("feeds" in feedsResult) || feedCreationStarted.current) return;
    const existingFeedIds = new Set(
      (feedsResult.feeds ?? []).map((feed) => feed.feedId),
    );
    const missingFeeds = ["ai-status-feed", "ai-chat"].filter(
      (feedId) => !existingFeedIds.has(feedId),
    );
    if (missingFeeds.length === 0) return;

    feedCreationStarted.current = true;
    void Promise.all(
      missingFeeds.map((feedId) =>
        createFeed(feedId, {
          metadata: { name: feedId === "ai-chat" ? "AI chat" : "AI status" },
        }),
      ),
    ).catch(() => {
      feedCreationStarted.current = false;
    });
  }, [createFeed, feedsResult]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ block: "nearest" });
  }, [chatMessages.length]);

  useEffect(() => {
    if (!isOpen) return;

    const controller = new AbortController();
    void refreshSpecs(controller.signal);

    return () => controller.abort();
  }, [isOpen, refreshSpecs]);

  const resizeTextarea = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = "72px";
    textarea.style.height = `${Math.min(160, Math.max(72, textarea.scrollHeight))}px`;
  };

  const submitMessage = async (event?: FormEvent) => {
    event?.preventDefault();
    const text = input.trim();
    if (!text || isRunActive) return;

    setSendError("");
    try {
      await createFeedMessage("ai-chat", {
        sender: me?.info?.name || "Guest",
        role: "user",
        content: text,
        timestamp: new Date().toISOString(),
      });
      setInput("");
      if (textareaRef.current) textareaRef.current.style.height = "72px";

      const triggerResponse = await fetch("/api/ai/design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: text, roomId: roomId, projectId: roomId }),
      });
      const triggerText = await triggerResponse.text();
      let triggerData: {
        runId?: string;
        publicToken?: string;
        error?: string;
      } = {};
      try {
        triggerData = JSON.parse(triggerText);
      } catch {
        throw new Error(
          triggerResponse.ok
            ? "Design service returned an invalid response."
            : `Design service returned HTTP ${triggerResponse.status}.`,
        );
      }
      if (!triggerResponse.ok || !triggerData.runId) {
        throw new Error(triggerData.error || "Unable to start design run.");
      }

      let token = triggerData.publicToken;
      if (!token) {
        const tokenResponse = await fetch("/api/ai/design/token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ runId: triggerData.runId }),
        });
        const tokenText = await tokenResponse.text();
        let tokenData: { token?: string; error?: string } = {};
        try {
          tokenData = JSON.parse(tokenText);
        } catch {
          throw new Error(
            tokenResponse.ok
              ? "Run-token service returned an invalid response."
              : `Run-token service returned HTTP ${tokenResponse.status}.`,
          );
        }
        if (!tokenResponse.ok || !tokenData.token) {
          throw new Error(tokenData.error || "Unable to authorize design run.");
        }
        token = tokenData.token;
      }

      completedRunId.current = "";
      setRunId(triggerData.runId);
      setPublicToken(token);
      setIsRunActive(true);
    } catch (error) {
      const message = friendlyRunError(
        error,
        "Unable to start design run. Please try again.",
      );
      setSendError(message);
      try {
        await createFeedMessage("ai-chat", {
          sender: "Ghost AI",
          role: "assistant",
          content: message,
          timestamp: new Date().toISOString(),
        });
      } catch {
        // The local error remains visible if the feed cannot be updated.
      }
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submitMessage();
    }
  };

  const openSpec = async (spec: ProjectSpec) => {
    setSelectedSpec(spec);
    setPreviewContent("");
    setPreviewError("");
    setPreviewLoading(true);
    try {
      const response = await fetch(
        `/api/projects/${roomId}/specs/${spec.id}/download`,
      );
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error || "Unable to load spec.");
      }
      setPreviewContent(await response.text());
    } catch (error) {
      setPreviewError(
        error instanceof Error ? error.message : "Unable to load spec.",
      );
    } finally {
      setPreviewLoading(false);
    }
  };

  const generateSpec = async () => {
    if (isSpecRunActive) return;
    setSpecRunError("");
    setIsSpecRunActive(true);
    try {
      let initialSpecCount = specs.length;
      try {
        const existingSpecsResponse = await fetch(
          `/api/projects/${roomId}/specs`,
        );
        if (existingSpecsResponse.ok) {
          const existingSpecsText = await existingSpecsResponse.text();
          const existingSpecsData = existingSpecsText
            ? JSON.parse(existingSpecsText)
            : {};
          if (Array.isArray(existingSpecsData.specs)) {
            initialSpecCount = existingSpecsData.specs.length;
          }
        }
      } catch {
        // The run can still start when the initial count cannot be read.
      }

      const chatHistory = chatMessages.flatMap((message) => {
        if (!isAiChatFeedMessage(message.data)) return [];
        return [{
          role: message.data.role,
          sender: message.data.sender,
          content: message.data.content,
          timestamp: message.data.timestamp,
        }];
      });
      let nodes: unknown[] = [];
      let edges: unknown[] = [];
      try {
        const canvasResponse = await fetch(`/api/projects/${roomId}/canvas`);
        if (canvasResponse.ok) {
          const canvasText = await canvasResponse.text();
          const canvas = canvasText ? JSON.parse(canvasText) : null;
          if (canvas && typeof canvas === "object") {
            if ("nodes" in canvas && Array.isArray(canvas.nodes)) {
              nodes = canvas.nodes;
            }
            if ("edges" in canvas && Array.isArray(canvas.edges)) {
              edges = canvas.edges;
            }
          }
        }
      } catch {
        // The spec can still be generated without a saved canvas snapshot.
      }
      const response = await fetch("/api/ai/spec", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId,
          chatHistory,
          nodes,
          edges,
        }),
      });
      const text = await response.text();
      let data: { runId?: string; error?: string } = {};
      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          throw new Error(
            response.ok
              ? "Spec service returned an invalid response."
              : `Spec service returned HTTP ${response.status}.`,
          );
        }
      }
      if (!response.ok || !data.runId) {
        throw new Error(data.error || "Unable to start spec generation.");
      }

      const tokenResponse = await fetch("/api/ai/spec/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ runId: data.runId }),
      });
      const tokenText = await tokenResponse.text();
      let tokenData: { token?: string; error?: string } = {};
      if (tokenText) {
        try {
          tokenData = JSON.parse(tokenText);
        } catch {
          throw new Error(
            tokenResponse.ok
              ? "Spec run-token service returned an invalid response."
              : `Spec run-token service returned HTTP ${tokenResponse.status}.`,
          );
        }
      }
      if (!tokenResponse.ok || !tokenData.token) {
        throw new Error(tokenData.error || "Unable to authorize spec run.");
      }

      completedRunId.current = "";
      setSpecRunId(data.runId);
      setSpecPublicToken(tokenData.token);

      for (let attempt = 0; attempt < 40; attempt += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 3000));
        try {
          const specsResponse = await fetch(`/api/projects/${roomId}/specs`);
          if (!specsResponse.ok) continue;
          const specsText = await specsResponse.text();
          const specsData = specsText ? JSON.parse(specsText) : {};
          if (
            Array.isArray(specsData.specs) &&
            specsData.specs.length > initialSpecCount
          ) {
            setSpecs(specsData.specs);
            setSpecRunError("");
            setIsSpecRunActive(false);
            setSpecRunId("");
            setSpecPublicToken("");
            return;
          }
        } catch {
          // Retry until the spec metadata is available or polling expires.
        }
      }

      setSpecRunError(
        "Spec generation did not appear in the project within 2 minutes.",
      );
      setIsSpecRunActive(false);
      setSpecRunId("");
      setSpecPublicToken("");
    } catch (error) {
      setSpecRunError(
        friendlyRunError(error, "Unable to start spec generation."),
      );
      setIsSpecRunActive(false);
    }
  };

  const downloadSpec = (spec: ProjectSpec) => {
    const link = document.createElement("a");
    link.href = `/api/projects/${roomId}/specs/${spec.id}/download`;
    link.download = spec.filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <aside
      aria-label="AI sidebar"
      aria-hidden={!isOpen}
      inert={!isOpen}
      className={`fixed right-4 top-16 z-50 flex h-[min(38rem,calc(100vh-5rem))] w-[min(26rem,calc(100vw-2rem))] origin-top-right flex-col overflow-hidden rounded-2xl border border-surface-border bg-base/95 shadow-2xl backdrop-blur transition-[opacity,transform] duration-200 ease-out ${
        isOpen
          ? "pointer-events-auto scale-100 opacity-100"
          : "pointer-events-none scale-95 opacity-0"
      }`}
    >
      <StatusListener onStatus={setAiStatus} />
      <header className="flex h-16 shrink-0 items-center gap-3 border-b border-surface-border px-4">
        <div className="flex size-9 items-center justify-center rounded-xl bg-accent-ai/20 text-accent-text">
          <Bot className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-primary-text">AI Workspace</h2>
          <p className="flex items-center gap-1.5 text-xs text-muted-text">
            {isAiActive ? (
              <>
                <span className="size-2 animate-pulse rounded-full bg-accent" />
                <span>{aiStatus || "Ghost AI is working..."}</span>
              </>
            ) : (
              "Collaborate with Ghost AI"
            )}
          </p>
        </div>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Close AI sidebar" onClick={onClose}>
          <X className="size-4" />
        </Button>
      </header>

      <Tabs defaultValue="architect" className="flex min-h-0 flex-1 flex-col p-3">
        <TabsList className="grid w-full grid-cols-2 bg-subtle">
          <TabsTrigger
            value="architect"
            className="text-muted-text data-active:bg-accent data-active:text-white"
          >
            AI Architect
          </TabsTrigger>
          <TabsTrigger
            value="specs"
            className="text-muted-text data-active:bg-accent data-active:text-white"
          >
            Specs
          </TabsTrigger>
        </TabsList>

        <TabsContent value="architect" className="flex min-h-0 flex-1 flex-col pt-3">
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-1">
            {chatMessages.length === 0 ? (
              <div className="flex min-h-full flex-col items-center justify-center py-8 text-center">
                <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-accent-ai/20 text-accent-text">
                  <Sparkles className="size-6" />
                </div>
                <p className="max-w-64 text-sm text-copy-muted">
                  Ask Ghost AI to shape an architecture or turn an idea into a plan.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {starterPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="rounded-full bg-subtle px-3 py-2 text-xs text-accent-text transition-colors hover:bg-elevated"
                      onClick={() => setInput(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3 py-2">
                {chatMessages.map((message) => {
                  if (!isAiChatFeedMessage(message.data)) return null;
                  const timestamp = new Date(message.data.timestamp);
                  return (
                    <div
                      key={message.id}
                      className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
                        message.data.role === "user"
                          ? "ml-auto border-2 border-brand/50 bg-brand-dim text-copy-primary"
                          : "mr-auto border border-surface-border bg-elevated text-accent-text"
                      }`}
                    >
                      <div className="mb-1 flex items-center gap-2 text-[11px] text-copy-muted">
                        <span className="font-medium">{message.data.sender}</span>
                        <time dateTime={message.data.timestamp}>
                          {timestamp.toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </time>
                      </div>
                      <p>{message.data.content}</p>
                    </div>
                  );
                })}
                <div ref={chatEndRef} />
              </div>
            )}
          </div>

          {sendError ? (
            <p role="alert" className="mt-2 text-xs text-red-400">
              {sendError}
            </p>
          ) : null}
          {isRunActive ? (
            <div className="mt-3 flex h-8 shrink-0 items-center gap-2 rounded-lg border border-surface-border bg-base px-3 text-xs text-copy-muted">
              <span className="size-1.5 animate-pulse rounded-full bg-brand" />
              <span className="truncate">{aiStatus || "Ghost AI is working..."}</span>
            </div>
          ) : null}
          <form className="mt-3 flex shrink-0 items-end gap-2" onSubmit={submitMessage}>
            <Textarea
              ref={textareaRef}
              value={input}
              disabled={isRunActive}
              onChange={(event) => {
                setInput(event.target.value);
                requestAnimationFrame(resizeTextarea);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Ask Ghost AI..."
              className="h-[72px] max-h-40 resize-none overflow-y-auto text-primary-text caret-primary-text [color-scheme:dark]"
            />
            <Button
              type="submit"
              size="icon"
              aria-label="Send message"
              className="bg-brand text-white hover:bg-brand/90 disabled:opacity-50"
              disabled={!input.trim() || isRunActive}
            >
              {isRunActive ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <Send className="size-4" />
              )}
            </Button>
          </form>
        </TabsContent>

        <TabsContent value="specs" className="flex min-h-0 flex-1 flex-col gap-3 pt-3">
          <Button
            type="button"
            className="w-full bg-accent text-white hover:bg-accent/90"
            onClick={() => void generateSpec()}
            disabled={isSpecRunActive}
          >
            {isSpecRunActive ? (
              <>
                <LoaderCircle className="size-4 animate-spin" />
                Generating Spec...
              </>
            ) : (
              "Generate Spec"
            )}
          </Button>
          {specRunError ? (
            <p role="alert" className="text-xs text-red-400">
              {specRunError}
            </p>
          ) : null}
          <ScrollArea className="min-h-0 flex-1">
            <div className="space-y-2 pr-3">
              {specsLoading ? (
                <div className="flex items-center gap-2 rounded-xl border border-surface-border px-3 py-3 text-xs text-copy-muted">
                  <LoaderCircle className="size-4 animate-spin" />
                  Loading specs...
                </div>
              ) : specsError ? (
                <p role="alert" className="rounded-xl border border-surface-border px-3 py-3 text-xs text-red-400">
                  {specsError}
                </p>
              ) : specs.length === 0 ? (
                <p className="rounded-xl border border-surface-border px-3 py-3 text-xs text-copy-muted">
                  No specs generated yet.
                </p>
              ) : (
                specs.map((spec) => (
                  <article
                    key={spec.id}
                    className="rounded-xl border border-surface-border bg-elevated p-3"
                  >
                    <button
                      type="button"
                      onClick={() => void openSpec(spec)}
                      className="flex w-full items-start gap-3 text-left"
                    >
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-subtle text-accent-text">
                        <FileText className="size-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-sm font-medium text-primary-text">
                          {spec.filename}
                        </h3>
                        <time className="mt-1 block text-xs text-copy-muted" dateTime={spec.createdAt}>
                          {new Date(spec.createdAt).toLocaleString()}
                        </time>
                      </div>
                    </button>
                    <div className="mt-2 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => downloadSpec(spec)}
                        aria-label={`Download ${spec.filename}`}
                      >
                        <Download className="size-4" />
                        Download
                      </Button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
      <Dialog
        open={selectedSpec !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedSpec(null);
        }}
      >
        <DialogContent className="max-h-[85vh] rounded-3xl border border-surface-border bg-popover sm:max-w-2xl">
          <DialogHeader className="pr-10">
            <DialogTitle>{selectedSpec?.filename ?? "Spec preview"}</DialogTitle>
          </DialogHeader>
          <ScrollArea className="h-[60vh] rounded-xl border border-surface-border bg-base p-4">
            {previewLoading ? (
              <div className="flex items-center gap-2 text-xs text-copy-muted">
                <LoaderCircle className="size-4 animate-spin" />
                Loading preview...
              </div>
            ) : previewError ? (
              <p role="alert" className="text-sm text-red-400">
                {previewError}
              </p>
            ) : (
              <div className="prose prose-invert max-w-none text-sm">
                <ReactMarkdown>{previewContent}</ReactMarkdown>
              </div>
            )}
          </ScrollArea>
          {selectedSpec ? (
            <div className="flex justify-end">
              <Button type="button" onClick={() => downloadSpec(selectedSpec)}>
                <Download className="size-4" />
                Download
              </Button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </aside>
  );
}

export function AiSidebar(props: AiSidebarProps) {
  const roomId = props.roomId?.trim();

  if (!roomId) {
    return null;
  }

  const authEndpoint = async (room?: string) => {
    const response = await fetch("/api/liveblocks-auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ room: room ?? roomId }),
    });
    if (!response.ok) throw new Error("Liveblocks authentication failed");
    return (await response.json()) as { token: string };
  };

  return (
    <LiveblocksProvider authEndpoint={authEndpoint}>
      <RoomProvider
        id={roomId}
        initialPresence={{ cursor: null, thinking: false }}
      >
        <ClientSideSuspense fallback={null}>
          <AiSidebarContent {...props} roomId={roomId} />
        </ClientSideSuspense>
      </RoomProvider>
    </LiveblocksProvider>
  );
}
