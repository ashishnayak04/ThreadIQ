"use client";

import { useRef, useState } from "react";
import { ArrowUp, Plus } from "lucide-react";

export function ChatComposer({
  onSubmit,
  pending,
  placeholder = "Ask your stylist anything about outfits, occasions, or closet pairings…",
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
    <div className="mx-auto w-full max-w-4xl">
      <div className="flex items-end gap-2 border border-[#141312] bg-[#FAF8F5] p-2 pl-4 focus-within:ring-1 focus-within:ring-[#141312]">
        {showNewConversation ? (
          <button
            type="button"
            className="mb-1 p-2 border border-[#E5E0D8] text-[#141312] hover:bg-[#E5E0D8]/40"
            onClick={onNewConversation}
            aria-label="Start a new conversation"
          >
            <Plus className="size-4" />
          </button>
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
          className="max-h-40 flex-1 resize-none bg-transparent py-2.5 text-xs sm:text-sm leading-relaxed text-[#141312] placeholder:text-[#8C867D] focus:outline-none font-sans"
        />
        <button
          type="button"
          className="size-9 shrink-0 border border-[#141312] bg-[#141312] text-[#FAF8F5] flex items-center justify-center transition-colors hover:bg-[#262422] disabled:opacity-40"
          onClick={submit}
          disabled={pending || !value.trim()}
          aria-label="Send message"
        >
          {pending ? (
            <span className="size-3.5 animate-spin border-2 border-white/40 border-t-white" />
          ) : (
            <ArrowUp className="size-4" />
          )}
        </button>
      </div>
      <p className="mt-2 text-center text-[11px] font-mono text-[#8C867D]">
        PRESS ENTER TO SEND · SHIFT + ENTER FOR NEW LINE
      </p>
    </div>
  );
}
