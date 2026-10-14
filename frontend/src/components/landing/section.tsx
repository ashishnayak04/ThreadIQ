import { cn } from "@/lib/utils";

interface SectionProps {
  id?: string;
  eyebrow?: string;
  title: React.ReactNode;
  description?: string;
  align?: "center" | "left";
  children: React.ReactNode;
  className?: string;
}

export function Section({
  id,
  eyebrow,
  title,
  description,
  align = "left",
  children,
  className,
}: SectionProps) {
  return (
    <section id={id} className={cn("py-24 border-b border-[#E5E0D8] bg-[#FAF8F5]", className)}>
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div
          className={cn(
            "mb-16 border-b border-[#E5E0D8] pb-8",
            align === "center" ? "text-center max-w-3xl mx-auto" : "text-left"
          )}
        >
          {eyebrow ? (
            <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#6B665F]">
              {eyebrow}
            </p>
          ) : null}
          <h2 className="mt-3 font-display text-3xl sm:text-5xl font-normal leading-tight tracking-tight text-[#141312]">
            {title}
          </h2>
          {description ? (
            <p className="mt-4 max-w-2xl text-sm sm:text-base leading-relaxed text-[#524F4A] font-sans">
              {description}
            </p>
          ) : null}
        </div>
        {children}
      </div>
    </section>
  );
}
