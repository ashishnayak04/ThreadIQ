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

      <h1 className="font-display text-3xl font-semibold tracking-tight">{title}</h1>
      {description ? (
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
      ) : null}

      <div className="mt-8">{children}</div>

      {footer ? (
        <p className="mt-8 text-center text-sm text-muted-foreground">{footer}</p>
      ) : null}
    </div>
  );
}
