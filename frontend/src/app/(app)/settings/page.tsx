"use client";

import { useState } from "react";
import { Loader2, Save } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { PasswordInput } from "@/components/auth/password-input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  useChangePassword,
  useDeleteAccount,
  useProfile,
  useUpdateProfile,
} from "@/lib/hooks/use-auth";

export default function SettingsPage() {
  const profile = useProfile();
  const user = profile.data?.user;

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="ACCOUNT PREFERENCES"
        title="Settings & Security"
        description="Manage your account profile, update authentication credentials, and data privacy."
      />

      {!user ? (
        <Skeleton className="h-40" />
      ) : (
        <div className="space-y-8 max-w-4xl">
          <AccountSection key={user.id} firstName={user.firstName} lastName={user.lastName} />
          <PasswordSection />
          <DangerSection />
        </div>
      )}
    </div>
  );
}

function AccountSection({ firstName, lastName }: { firstName: string; lastName: string }) {
  const update = useUpdateProfile();
  const [name, setName] = useState({ firstName, lastName });
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    const f = name.firstName.trim();
    const l = name.lastName.trim();
    if (!f || !l) return setError("First and last name are required.");
    if (f.length > 50 || l.length > 50) return setError("Names cannot exceed 50 characters.");
    setError(null);
    update.mutate({ firstName: f, lastName: l });
  };

  return (
    <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 sm:p-8 space-y-6">
      <div className="border-b border-[#E5E0D8] pb-3">
        <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-[#141312]">
          [01] PROFILE DETAILS
        </h2>
        <p className="mt-1 text-xs text-[#524F4A]">
          Your display name across the platform and stylist consultations.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="first-name" className="text-xs font-mono font-bold uppercase tracking-wider text-[#141312]">
            First Name
          </label>
          <input
            id="first-name"
            value={name.firstName}
            maxLength={50}
            onChange={(e) => setName((n) => ({ ...n, firstName: e.target.value }))}
            className="h-10 w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 text-xs text-[#141312] focus:border-[#141312] focus:outline-none"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="last-name" className="text-xs font-mono font-bold uppercase tracking-wider text-[#141312]">
            Last Name
          </label>
          <input
            id="last-name"
            value={name.lastName}
            maxLength={50}
            onChange={(e) => setName((n) => ({ ...n, lastName: e.target.value }))}
            className="h-10 w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 text-xs text-[#141312] focus:border-[#141312] focus:outline-none"
          />
        </div>
      </div>

      {error ? <p className="text-xs font-mono font-bold text-[#9E2A1B]">{error}</p> : null}

      <div className="flex justify-end pt-2">
        <button
          onClick={save}
          disabled={update.isPending}
          className="flex items-center gap-2 border border-[#141312] bg-[#141312] px-6 py-2.5 text-xs font-bold uppercase tracking-widest text-[#FAF8F5] transition-colors hover:bg-[#262422] disabled:opacity-50"
        >
          {update.isPending ? (
            <>
              <Loader2 className="size-3.5 animate-spin" />
              <span>Saving…</span>
            </>
          ) : (
            <>
              <Save className="size-3.5" />
              <span>Save Changes</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

function PasswordSection() {
  const change = useChangePassword();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [error, setError] = useState<string | null>(null);

  const reset = () => setForm({ currentPassword: "", newPassword: "", confirm: "" });

  const save = () => {
    const { currentPassword, newPassword, confirm } = form;
    if (!currentPassword) return setError("Enter your current password.");
    if (newPassword.length < 8) return setError("New password must be at least 8 characters.");
    if (!/[a-zA-Z]/.test(newPassword) || !/[0-9]/.test(newPassword))
      return setError("New password must contain both letters and numbers.");
    if (newPassword !== confirm) return setError("New passwords do not match.");
    setError(null);
    change.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: reset,
        onError: () => reset(),
      },
    );
  };

  return (
    <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 sm:p-8 space-y-6">
      <div className="border-b border-[#E5E0D8] pb-3">
        <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-[#141312]">
          [02] CHANGE PASSWORD
        </h2>
        <p className="mt-1 text-xs text-[#524F4A]">
          Ensure your account uses a secure password (minimum 8 characters).
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="current-password" className="text-xs font-mono font-bold uppercase tracking-wider text-[#141312]">
            Current Password
          </label>
          <PasswordInput
            id="current-password"
            value={form.currentPassword}
            onChange={(e) => setForm((f) => ({ ...f, currentPassword: e.target.value }))}
            className="rounded-none border-[#E5E0D8] bg-[#FAF8F5] h-10 text-xs"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="new-password" className="text-xs font-mono font-bold uppercase tracking-wider text-[#141312]">
              New Password
            </label>
            <PasswordInput
              id="new-password"
              value={form.newPassword}
              onChange={(e) => setForm((f) => ({ ...f, newPassword: e.target.value }))}
              className="rounded-none border-[#E5E0D8] bg-[#FAF8F5] h-10 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="confirm-password" className="text-xs font-mono font-bold uppercase tracking-wider text-[#141312]">
              Confirm New Password
            </label>
            <PasswordInput
              id="confirm-password"
              value={form.confirm}
              onChange={(e) => setForm((f) => ({ ...f, confirm: e.target.value }))}
              className="rounded-none border-[#E5E0D8] bg-[#FAF8F5] h-10 text-xs"
            />
          </div>
        </div>
      </div>

      {error ? <p className="text-xs font-mono font-bold text-[#9E2A1B]">{error}</p> : null}

      <div className="flex justify-end pt-2">
        <button
          onClick={save}
          disabled={change.isPending}
          className="flex items-center gap-2 border border-[#141312] bg-[#141312] px-6 py-2.5 text-xs font-bold uppercase tracking-widest text-[#FAF8F5] transition-colors hover:bg-[#262422] disabled:opacity-50"
        >
          {change.isPending ? (
            <>
              <Loader2 className="size-3.5 animate-spin" />
              <span>Updating…</span>
            </>
          ) : (
            "Update Password"
          )}
        </button>
      </div>
    </div>
  );
}

function DangerSection() {
  const remove = useDeleteAccount();

  return (
    <div className="border border-[#9E2A1B]/30 bg-[#FAF8F5] p-6 sm:p-8 space-y-4">
      <div className="border-b border-[#9E2A1B]/20 pb-3">
        <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-[#9E2A1B]">
          [03] DANGER ZONE
        </h2>
        <p className="mt-1 text-xs text-[#524F4A]">
          Permanently erase your account, style profile, and all saved lookbook items.
        </p>
      </div>

      <div className="flex justify-end pt-2">
        <Dialog>
          <DialogTrigger asChild>
            <button className="border border-[#9E2A1B] bg-transparent text-[#9E2A1B] hover:bg-[#9E2A1B] hover:text-white px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors">
              Delete Account
            </button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-sm bg-[#FAF8F5] border border-[#141312] p-6 rounded-none">
            <DialogHeader>
              <DialogTitle className="font-display text-lg font-bold text-[#141312]">
                Permanently Delete Account?
              </DialogTitle>
              <DialogDescription className="text-xs text-[#524F4A] leading-relaxed">
                This action is irreversible. All style calibrations, conversation history, and saved looks will be wiped.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="mt-4 gap-2">
              <DialogTrigger asChild>
                <button className="border border-[#E5E0D8] px-4 py-2 text-xs font-bold uppercase">
                  Cancel
                </button>
              </DialogTrigger>
              <button
                onClick={() => remove.mutate()}
                disabled={remove.isPending}
                className="border border-[#9E2A1B] bg-[#9E2A1B] text-white px-4 py-2 text-xs font-bold uppercase disabled:opacity-50"
              >
                {remove.isPending ? "Deleting…" : "Confirm Delete"}
              </button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
