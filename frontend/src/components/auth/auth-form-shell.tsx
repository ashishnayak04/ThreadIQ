import { Logo } from "@/components/shared/logo";

interface AuthFormShellProps {
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function AuthFormShell({ title, description, children, footer }: AuthFormShellProps) {
  return (
    <div className="w-full">
      <div className="mb-8 lg:hidden">
        <Logo />
      </div>

      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#141312]">
        {title}
      </h1>
      {description ? (
        <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#524F4A] font-sans">
          {description}
        </p>
      ) : null}

      <div className="mt-8">{children}</div>

      {footer ? (
        <div className="mt-8 pt-6 border-t border-[#E5E0D8] text-center text-xs text-[#524F4A]">
          {footer}
        </div>
      ) : null}
    </div>
  );
}
