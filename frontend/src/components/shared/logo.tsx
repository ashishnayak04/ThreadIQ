import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("size-9", className)}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="13" fill="var(--primary)" />
      <path
        d="M12 20h5.5c1 0 1.8.8 1.8 1.8s-.8 1.8-1.8 1.8h-1.4c-1 0-1.8.8-1.8 1.8s.8 1.8 1.8 1.8H23"
        stroke="var(--primary-foreground)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="27.5" cy="14" r="2.6" fill="var(--gold)" />
      <path
        d="M17.5 26.5 27.5 14"
        stroke="var(--primary-foreground)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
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
          "font-display text-xl font-semibold tracking-tight text-foreground",
          wordmarkClassName,
        )}
      >
        ThreadIQ
      </span>
    </span>
  );
}
