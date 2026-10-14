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
    <header className="flex items-center justify-between border-b border-[#E5E0D8] bg-[#FAF8F5] px-6 py-3.5">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={() => router.push("/history")}
          className="p-1.5 border border-[#E5E0D8] text-[#141312] hover:bg-[#E5E0D8]/40 lg:hidden"
          aria-label="Back to conversations"
        >
          <ArrowLeft className="size-4" />
        </button>
        <div className="min-w-0 flex-1">
          {session ? (
            <>
              <div className="flex items-center gap-2">
                <span className="size-2 bg-[#141312]" />
                <h1 className="truncate font-display text-base font-bold leading-tight text-[#141312]">
                  {session.title}
                </h1>
              </div>
              <p className="text-[10px] font-mono text-[#6B665F] uppercase">
                {session.updatedAt ? `UPDATED ${formatRelativeTime(session.updatedAt)}` : "NEW CONSULTATION"}
              </p>
            </>
          ) : (
            <Skeleton className="h-4 w-40" />
          )}
        </div>
      </div>
      {session ? <ChatSessionMenu sessionId={session.id} title={session.title} /> : null}
    </header>
  );

  let body: React.ReactNode;

  if (sessionQuery.isPending) {
    body = (
      <div className="flex-1 space-y-5 px-6 py-8">
        {[0, 1, 2].map((i) => (
          <div key={i} className={i % 2 === 0 ? "flex justify-end" : "flex justify-start"}>
            <Skeleton className={i % 2 === 0 ? "h-16 w-2/3" : "h-24 w-3/4"} />
          </div>
        ))}
      </div>
    );
  } else if (sessionQuery.isError) {
    body = (
      <div className="flex flex-1 items-center justify-center p-6">
        <ErrorState
          title="Could not open this styling consultation"
          onRetry={() => sessionQuery.refetch()}
        />
      </div>
    );
  } else if (messages.length === 0 && !pendingItem) {
    body = (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center bg-[#FAF8F5]">
        <div className="border border-[#141312] p-4 bg-white mb-2">
          <MessagesSquare className="size-6 text-[#141312]" />
        </div>
        <h2 className="font-display text-xl font-bold text-[#141312]">Start Your Consultation</h2>
        <p className="max-w-md text-xs sm:text-sm leading-relaxed text-[#524F4A] font-sans">
          Ask your personal stylist for outfit recommendations for any event, budget, or clothes you already own.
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
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col pb-16 lg:h-dvh lg:pb-0 bg-[#FAF8F5]">
      {header}
      {body}
      <div className="border-t border-[#E5E0D8] bg-[#FAF8F5] p-4 sm:p-5">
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
