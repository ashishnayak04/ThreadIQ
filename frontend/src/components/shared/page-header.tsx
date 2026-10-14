import { cn } from "@/lib/utils";

interface PageHeaderProps {
  eyebrow?: string;
  title: React.ReactNode;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function PageHeader({ eyebrow, title, description, actions, className }: PageHeaderProps) {
  return (
    <div className={cn("border-b border-[#E5E0D8] pb-6 mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="max-w-3xl space-y-1.5">
        {eyebrow ? (
          <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#6B665F]">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#141312]">
          {title}
        </h1>
        {description ? (
          <p className="text-xs sm:text-sm leading-relaxed text-[#524F4A] font-sans">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2.5">{actions}</div> : null}
    </div>
  );
}
