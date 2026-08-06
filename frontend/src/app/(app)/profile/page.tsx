"use client";

import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { StyleProfileForm } from "@/components/profile/style-profile-form";
import { useStyleProfile } from "@/lib/hooks/use-style-profile";

export default function ProfilePage() {
  const profile = useStyleProfile();

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Personalization"
        title="Your style profile"
        description="The taste, budget, and occasions that shape every look ThreadIQ designs for you."
      />

      {profile.isPending ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Skeleton className="h-48" />
            <Skeleton className="h-40" />
          </div>
          <Skeleton className="h-96" />
        </div>
      ) : (
        <StyleProfileForm profile={profile.data?.styleProfile ?? null} />
      )}
    </div>
  );
}
