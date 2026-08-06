"use client";

import type { MessageRole } from "@/lib/api/types";

export function MessageBubble({
  role,
  content,
  failed,
}: {
  role: MessageRole;
  content: string;
  failed?: boolean;
}) {
  const isUser = role === "USER";

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div
          className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-sage-600 px-4 py-3 text-sm leading-relaxed text-sage-50 shadow-card sm:max-w-[70%] ${
            failed ? "opacity-60" : ""
          }`}
        >
          {content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sage-100 text-xs font-semibold text-sage-700">
        TQ
      </span>
      <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-tl-md border border-border bg-card px-4 py-3 text-sm leading-relaxed text-foreground shadow-card sm:max-w-[75%]">
        {content}
      </div>
    </div>
  );
}
