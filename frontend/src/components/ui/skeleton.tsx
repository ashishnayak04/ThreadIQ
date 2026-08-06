import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("relative overflow-hidden rounded-xl bg-sand-200/70", className)}
      aria-hidden="true"
      {...props}
    >
      <div className="absolute inset-0 animate-shimmer" />
    </div>
  );
}

export { Skeleton };
