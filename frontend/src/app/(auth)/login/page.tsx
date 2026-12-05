"use client";

import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, Loader2 } from "lucide-react";

import { RedirectIfAuthed } from "@/components/auth/redirect-if-authed";
import { AuthFormShell } from "@/components/auth/auth-form-shell";
import { PasswordInput } from "@/components/auth/password-input";
import { useLogin } from "@/lib/hooks/use-auth";
import { useMounted } from "@/lib/hooks/use-mounted";
import { authDestination } from "@/lib/auth-destination";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const login = useLogin();
  const mounted = useMounted();
  const registerHref = mounted ? `/register?next=${encodeURIComponent(authDestination())}` : "/register";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  return (
    <>
      <RedirectIfAuthed />
      <AuthFormShell
        title="Sign In To ThreadIQ"
        description="Access your calibrated style profile, digital lookbook, and AI stylist."
        footer={
          <>
            New to ThreadIQ?{" "}
            <Link href={registerHref} className="font-bold text-[#141312] underline underline-offset-4">
              Create an account free
            </Link>
          </>
        }
      >
        <form onSubmit={handleSubmit((values) => login.mutate(values))} className="space-y-5" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="email" className="text-xs font-mono font-bold uppercase tracking-wider text-[#141312]">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={Boolean(errors.email)}
              {...register("email")}
              className="h-10 w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 text-xs text-[#141312] placeholder:text-[#8C867D] focus:border-[#141312] focus:outline-none"
            />
            {errors.email ? (
              <p className="text-xs font-mono text-[#9E2A1B]">{errors.email.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="text-xs font-mono font-bold uppercase tracking-wider text-[#141312]">
              Password
            </label>
            <PasswordInput
              id="password"
              autoComplete="current-password"
              placeholder="Your password"
              aria-invalid={Boolean(errors.password)}
              {...register("password")}
              className="rounded-none border-[#E5E0D8] bg-[#FAF8F5] h-10 text-xs"
            />
            {errors.password ? (
              <p className="text-xs font-mono text-[#9E2A1B]">{errors.password.message}</p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={login.isPending}
            className="flex w-full items-center justify-center gap-2 border border-[#141312] bg-[#141312] py-3.5 text-xs font-bold uppercase tracking-widest text-[#FAF8F5] transition-colors hover:bg-[#262422] disabled:opacity-50"
          >
            {login.isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <ArrowRight className="size-4" />
            )}
            <span>{login.isPending ? "Signing In…" : "Sign In"}</span>
          </button>
        </form>
      </AuthFormShell>
    </>
  );
}
