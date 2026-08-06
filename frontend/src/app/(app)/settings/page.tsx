"use client";

import { useState } from "react";
import { Loader2, Save, ShieldAlert, Trash2, UserRound } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { PasswordInput } from "@/components/auth/password-input";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
    <div className="space-y-8">
      <PageHeader
        eyebrow="Account"
        title="Settings"
        description="Your account details, password, and how ThreadIQ handles your data."
      />

      {!user ? (
        <Skeleton className="h-40" />
      ) : (
        <div className="space-y-6">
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
    if (f.length > 50 || l.length > 50) return setError("Names can't be longer than 50 characters.");
    setError(null);
    update.mutate({ firstName: f, lastName: l });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserRound className="size-4.5 text-sage-600" />
          Profile details
        </CardTitle>
        <CardDescription>
          How we greet you across the app and in recommendations.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="first-name">First name</Label>
            <Input
              id="first-name"
              value={name.firstName}
              maxLength={50}
              onChange={(e) => setName((n) => ({ ...n, firstName: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="last-name">Last name</Label>
            <Input
              id="last-name"
              value={name.lastName}
              maxLength={50}
              onChange={(e) => setName((n) => ({ ...n, lastName: e.target.value }))}
            />
          </div>
        </div>
        {error ? <p className="text-sm font-medium text-destructive">{error}</p> : null}
        <div className="flex justify-end">
          <Button
            onClick={save}
            disabled={update.isPending}
            className="w-full sm:w-auto"
          >
            {update.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving…
              </>
            ) : (
              <>
                <Save className="size-4" />
                Save changes
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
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
      return setError("New password needs at least one letter and one number.");
    if (newPassword !== confirm) return setError("New passwords don't match.");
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
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldAlert className="size-4.5 text-sage-600" />
          Change password
        </CardTitle>
        <CardDescription>
          Use at least 8 characters, with a mix of letters and numbers.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="current-password">Current password</Label>
          <PasswordInput
            id="current-password"
            value={form.currentPassword}
            onChange={(e) => setForm((f) => ({ ...f, currentPassword: e.target.value }))}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="new-password">New password</Label>
            <PasswordInput
              id="new-password"
              value={form.newPassword}
              onChange={(e) => setForm((f) => ({ ...f, newPassword: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-password">Confirm new password</Label>
            <PasswordInput
              id="confirm-password"
              value={form.confirm}
              onChange={(e) => setForm((f) => ({ ...f, confirm: e.target.value }))}
            />
          </div>
        </div>
        {error ? <p className="text-sm font-medium text-destructive">{error}</p> : null}
        <div className="flex justify-end">
          <Button onClick={save} disabled={change.isPending} className="w-full sm:w-auto">
            {change.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Updating…
              </>
            ) : (
              "Update password"
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function DangerSection() {
  const remove = useDeleteAccount();

  return (
    <Card className="border-destructive/30">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-destructive">
          <Trash2 className="size-4.5" />
          Delete account
        </CardTitle>
        <CardDescription>
          Permanently removes your profile, conversations, and saved looks. This can't be undone.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex justify-end">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="destructive">Delete account</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>Delete your account?</DialogTitle>
              <DialogDescription>
                This permanently deletes your account, style profile, conversations, and all saved
                looks.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogTrigger asChild>
                <Button variant="ghost">Keep my account</Button>
              </DialogTrigger>
              <Button
                variant="destructive"
                onClick={() => remove.mutate()}
                disabled={remove.isPending}
              >
                {remove.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Trash2 className="size-4" />
                )}
                Delete everything
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
