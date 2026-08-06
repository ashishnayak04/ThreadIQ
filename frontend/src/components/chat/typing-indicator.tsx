export function TypingIndicator() {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sage-100 text-xs font-semibold text-sage-700">
        TQ
      </span>
      <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-border bg-card px-4 py-3.5 shadow-card">
        <span className="size-1.5 animate-bounce rounded-full bg-sand-500 [animation-delay:0ms]" />
        <span className="size-1.5 animate-bounce rounded-full bg-sand-500 [animation-delay:120ms]" />
        <span className="size-1.5 animate-bounce rounded-full bg-sand-500 [animation-delay:240ms]" />
      </div>
    </div>
  );
}
