"use client";

import { useEffect, useRef } from "react";

import { MessageBubble } from "@/components/chat/message-bubble";
import { TypingIndicator } from "@/components/chat/typing-indicator";
import { RecommendationCard } from "@/components/shared/recommendation-card";
import type { ChatMessage, Recommendation } from "@/lib/api/types";

function ChatScroller({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  });

  return (
    <div ref={ref} className="flex-1 overflow-y-auto no-scrollbar">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 sm:px-6">
        {children}
      </div>
    </div>
  );
}

export function ChatMessages({
  messages,
  recByMessageId,
  pending,
  optimistic,
  failed,
  onRetry,
  onSave,
  saving,
}: {
  messages: ChatMessage[];
  recByMessageId: Record<string, Recommendation>;
  pending?: boolean;
  optimistic?: { userMessage: ChatMessage; clientMessageId: string };
  failed?: { content: string; clientMessageId: string };
  onRetry?: (content: string, clientMessageId: string) => void;
  onSave?: (recommendation: Recommendation) => void;
  saving?: boolean;
}) {
  const visible = messages.filter((m) => m.role !== "SYSTEM" || m.content);

  return (
    <ChatScroller>
      {visible.map((message) => {
        const rec = message.role === "ASSISTANT" ? recByMessageId[message.id] : undefined;

        return (
          <div key={message.id} className="space-y-3">
            <MessageBubble role={message.role} content={message.content} />
            {rec ? (
              <div className="max-w-[90%] sm:max-w-[80%]">
                <RecommendationCard
                  recommendation={rec}
                  onSave={onSave ? () => onSave(rec) : undefined}
                  saving={saving}
                  onOpen={() => {
                    /* nothing — already in session */
                  }}
                />
              </div>
            ) : null}
          </div>
        );
      })}

      {optimistic ? (
        <div className="space-y-3">
          <MessageBubble role="USER" content={optimistic.userMessage.content} />
          {pending ? <TypingIndicator /> : null}
        </div>
      ) : pending ? (
        <TypingIndicator />
      ) : null}

      {failed ? (
        <div className="space-y-2">
          <MessageBubble role="USER" content={failed.content} failed />
          <div className="flex justify-end pr-1">
            <button
              type="button"
              onClick={() => onRetry?.(failed.content, failed.clientMessageId)}
              className="text-xs font-semibold text-sage-700 underline-offset-2 hover:underline"
            >
              Tap to retry
            </button>
          </div>
        </div>
      ) : null}
    </ChatScroller>
  );
}
