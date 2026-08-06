"use client";

import { useRef, useState } from "react";
import { ArrowUp, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";

export function ChatComposer({
  onSubmit,
  pending,
  placeholder = "Ask your stylist anything…",
  showNewConversation,
  onNewConversation,
}: {
  onSubmit: (content: string) => void;
  pending?: boolean;
  placeholder?: string;
  showNewConversation?: boolean;
  onNewConversation?: () => void;
}) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const submit = () => {
    const trimmed = value.trim();
    if (!trimmed || pending) return;
    onSubmit(trimmed);
    setValue("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const autoGrow = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 160) + "px";
  };

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="flex items-end gap-2 rounded-2xl border border-border bg-card p-2 pl-3.5 shadow-card transition-colors focus-within:border-sage-400 focus-within:ring-2 focus-within:ring-ring">
        {showNewConversation ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="mb-0.5 size-9 shrink-0 rounded-xl text-muted-foreground"
            onClick={onNewConversation}
            aria-label="Start a new conversation"
          >
            <Plus className="size-4.5" />
          </Button>
        ) : null}
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            autoGrow();
          }}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder={placeholder}
          className="max-h-40 flex-1 resize-none bg-transparent py-2 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
        <Button
          type="button"
          size="icon"
          className="size-9 shrink-0 rounded-xl"
          onClick={submit}
          disabled={pending || !value.trim()}
          aria-label="Send message"
        >
          {pending ? (
            <span className="size-4 animate-spin rounded-full border-2 border-sage-50/40 border-t-sage-50" />
          ) : (
            <ArrowUp className="size-4.5" />
          )}
        </Button>
      </div>
      <p className="mt-2 text-center text-[11px] text-muted-foreground">
        Enter to send · Shift + Enter for a new line
      </p>
    </div>
  );
}
