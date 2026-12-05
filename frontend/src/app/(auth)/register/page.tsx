 "use client";

import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, ArrowRight } from "lucide-react";

import { RedirectIfAuthed } from "@/components/auth/redirect-if-authed";
import { AuthFormShell } from "@/components/auth/auth-form-shell";
import { PasswordInput } from "@/components/auth/password-input";
import { useRegister } from "@/lib/hooks/use-auth";
import { useMounted } from "@/lib/hooks/use-mounted";
import { authDestination } from "@/lib/auth-destination";

const registerSchema = z
  .object({
    firstName: z.string().trim().min(1, "First name is required").max(50),
    lastName: z.string().trim().min(1, "Last name is required").max(50),
    email: z.string().trim().toLowerCase().email("Enter a valid email address"),
    password: z
      .string()
      .min(8, "At least 8 characters")
      .max(128)
      .regex(/[a-zA-Z]/, "Include a letter")
      .regex(/\d/, "Include a number"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const registerUser = useRegister();
  const mounted = useMounted();
  const loginHref = mounted ? `/login?next=${encodeURIComponent(authDestination())}` : "/login";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  return (
    <>
      <RedirectIfAuthed />
      <AuthFormShell
        title="Create Your Style Profile"
        description="Free forever. Instant personalized outfit recommendations in minutes."
        footer={
          <>
            Already have an account?{" "}
            <Link href={loginHref} className="font-bold text-[#141312] underline underline-offset-4">
              Sign in
            </Link>
          </>
        }
      >
        <form
          onSubmit={handleSubmit((values) => {
            registerUser.mutate({
              firstName: values.firstName,
              lastName: values.lastName,
              email: values.email,
              password: values.password,
            });
          })}
          className="space-y-5"
          noValidate
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="firstName" className="text-xs font-mono font-bold uppercase tracking-wider text-[#141312]">
                First Name
              </label>
              <input
                id="firstName"
                autoComplete="given-name"
                placeholder="Maya"
                aria-invalid={Boolean(errors.firstName)}
                {...register("firstName")}
                className="h-10 w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 text-xs text-[#141312] placeholder:text-[#8C867D] focus:border-[#141312] focus:outline-none"
              />
              {errors.firstName ? (
                <p className="text-xs font-mono text-[#9E2A1B]">{errors.firstName.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <label htmlFor="lastName" className="text-xs font-mono font-bold uppercase tracking-wider text-[#141312]">
                Last Name
              </label>
              <input
                id="lastName"
                autoComplete="family-name"
                placeholder="Patel"
                aria-invalid={Boolean(errors.lastName)}
                {...register("lastName")}
                className="h-10 w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 text-xs text-[#141312] placeholder:text-[#8C867D] focus:border-[#141312] focus:outline-none"
              />
              {errors.lastName ? (
                <p className="text-xs font-mono text-[#9E2A1B]">{errors.lastName.message}</p>
              ) : null}
            </div>
          </div>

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
              autoComplete="new-password"
              placeholder="8+ characters, with a letter and a number"
              aria-invalid={Boolean(errors.password)}
              {...register("password")}
              className="rounded-none border-[#E5E0D8] bg-[#FAF8F5] h-10 text-xs"
            />
            {errors.password ? (
              <p className="text-xs font-mono text-[#9E2A1B]">{errors.password.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="confirmPassword" className="text-xs font-mono font-bold uppercase tracking-wider text-[#141312]">
              Confirm Password
            </label>
            <PasswordInput
              id="confirmPassword"
              autoComplete="new-password"
              placeholder="Repeat your password"
              aria-invalid={Boolean(errors.confirmPassword)}
              {...register("confirmPassword")}
              className="rounded-none border-[#E5E0D8] bg-[#FAF8F5] h-10 text-xs"
            />
            {errors.confirmPassword ? (
              <p className="text-xs font-mono text-[#9E2A1B]">
                {errors.confirmPassword.message}
              </p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={registerUser.isPending}
            className="flex w-full items-center justify-center gap-2 border border-[#141312] bg-[#141312] py-3.5 text-xs font-bold uppercase tracking-widest text-[#FAF8F5] transition-colors hover:bg-[#262422] disabled:opacity-50"
          >
            {registerUser.isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <ArrowRight className="size-4" />
            )}
            <span>{registerUser.isPending ? "Creating Account…" : "Create Style Profile"}</span>
          </button>
        </form>
      </AuthFormShell>
    </>
  );
}
