"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, MessagesSquare } from "lucide-react";

import { ChatComposer } from "@/components/chat/chat-composer";
import { ChatMessages } from "@/components/chat/chat-messages";
import { ChatSessionMenu } from "@/components/chat/chat-session-menu";
import { ErrorState } from "@/components/shared/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { recommendationsApi } from "@/lib/api/endpoints";
import { useSaveLook, useSendMessage, useSession } from "@/lib/hooks/use-chat";
import { formatRelativeTime } from "@/lib/utils";
import type { ChatMessage, Recommendation } from "@/lib/api/types";

interface PendingItem {
  content: string;
  clientMessageId: string;
}

export default function ConversationPage() {
  const params = useParams<{ sessionId: string }>();
  const sessionId = params.sessionId;
  const router = useRouter();

  const sessionQuery = useSession(sessionId);
  const session = sessionQuery.data?.session;
  const messages = sessionQuery.data?.messages ?? [];

  const sessionRecs = useQuery({
    queryKey: ["sessions", "recommendations", sessionId],
    queryFn: () => recommendationsApi.listForSession(sessionId, 1, 100),
    enabled: Boolean(sessionId),
  });

  const sendMessage = useSendMessage();
  const saveLook = useSaveLook();

  const [pendingItem, setPendingItem] = useState<PendingItem | null>(null);
  const [failedItem, setFailedItem] = useState<PendingItem | null>(null);

  const recByMessageId = useMemo(() => {
    const map: Record<string, Recommendation> = {};
    for (const rec of sessionRecs.data?.items ?? []) {
      if (rec.messageId && !map[rec.messageId]) map[rec.messageId] = rec;
    }
    return map;
  }, [sessionRecs.data]);

  const isSending = Boolean(pendingItem);

  const dispatch = (content: string, clientMessageId: string) => {
    setPendingItem({ content, clientMessageId });
    setFailedItem(null);
    sendMessage.mutate(
      { sessionId, content, clientMessageId },
      {
        onSuccess: () => setPendingItem(null),
        onError: () => {
          setFailedItem({ content, clientMessageId });
          setPendingItem(null);
        },
      },
    );
  };

  const handleSend = (content: string) => {
    dispatch(content, crypto.randomUUID());
  };

  const optimistic: { userMessage: ChatMessage; clientMessageId: string } | undefined = pendingItem
    ? {
        userMessage: {
          id: `pending-${pendingItem.clientMessageId}`,
          sessionId,
          role: "USER",
          content: pendingItem.content,
          clientMessageId: pendingItem.clientMessageId,
          tokenCount: null,
          meta: null,
          createdAt: new Date().toISOString(),
        },
        clientMessageId: pendingItem.clientMessageId,
      }
    : undefined;

  const header = (
    <header className="flex items-center gap-2 border-b border-border bg-background/80 px-4 py-3 backdrop-blur-xl sm:px-6">
      <Button
        asChild
        variant="ghost"
        size="icon"
        className="size-9 lg:hidden"
        aria-label="Back to conversations"
      >
        <a href="/history">
          <ArrowLeft className="size-4.5" />
        </a>
      </Button>
      <div className="min-w-0 flex-1">
        {session ? (
          <>
            <h1 className="truncate font-display text-base font-semibold leading-tight">
              {session.title}
            </h1>
            <p className="text-[11px] text-muted-foreground">
              {session.updatedAt ? `Updated ${formatRelativeTime(session.updatedAt)}` : "New conversation"}
            </p>
          </>
        ) : (
          <Skeleton className="h-4 w-40" />
        )}
      </div>
      {session ? <ChatSessionMenu sessionId={session.id} title={session.title} /> : null}
    </header>
  );

  let body: React.ReactNode;

  if (sessionQuery.isPending) {
    body = (
      <div className="flex-1 space-y-5 px-4 py-6 sm:px-6">
        {[0, 1, 2].map((i) => (
          <div key={i} className={i % 2 === 0 ? "flex justify-end" : "flex justify-start"}>
            <Skeleton className={i % 2 === 0 ? "h-14 w-2/3 rounded-2xl" : "h-20 w-3/4 rounded-2xl"} />
          </div>
        ))}
      </div>
    );
  } else if (sessionQuery.isError) {
    body = (
      <div className="flex flex-1 items-center justify-center">
        <ErrorState
          title="Couldn't open this conversation"
          onRetry={() => sessionQuery.refetch()}
        />
      </div>
    );
  } else if (messages.length === 0 && !pendingItem) {
    body = (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-sage-100 text-sage-700">
          <MessagesSquare className="size-5" strokeWidth={1.75} />
        </span>
        <h2 className="font-display text-lg font-semibold">Start the conversation</h2>
        <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
          Ask about an occasion, an outfit, or how to wear what's already in your closet.
        </p>
      </div>
    );
  } else {
    body = (
      <ChatMessages
        messages={messages}
        recByMessageId={recByMessageId}
        pending={isSending}
        optimistic={optimistic}
        failed={failedItem ?? undefined}
        onRetry={(content, clientMessageId) => dispatch(content, clientMessageId)}
        onSave={(rec) => saveLook.mutate(rec.id)}
        saving={saveLook.isPending}
      />
    );
  }

  return (
    <div className="flex h-[calc(100dvh-4rem)] flex-col pb-16 lg:h-dvh lg:pb-0">
      {header}
      {body}
      <div className="border-t border-border bg-background/60 p-3 backdrop-blur-xl sm:p-4">
        <ChatComposer
          onSubmit={handleSend}
          pending={isSending}
          showNewConversation
          onNewConversation={() => router.push("/stylist")}
        />
      </div>
    </div>
  );
}
