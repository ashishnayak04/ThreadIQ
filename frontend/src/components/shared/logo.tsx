import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "flex size-7 items-center justify-center bg-[#141312] text-[#FAF8F5] font-serif text-sm font-bold tracking-tighter select-none",
        className
      )}
      aria-hidden="true"
    >
      TQ
    </span>
  );
}

export function Logo({
  className,
  wordmarkClassName,
}: {
  className?: string;
  wordmarkClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span
        className={cn(
          "font-display text-lg font-bold tracking-widest text-[#141312] uppercase",
          wordmarkClassName
        )}
      >
        ThreadIQ
      </span>
    </span>
  );
}
