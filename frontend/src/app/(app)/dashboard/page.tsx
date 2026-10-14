"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bookmark,
  Compass,
  Heart,
  MessagesSquare,
  Plus,
  Shirt,
  Sparkles,
} from "lucide-react";

import { LookCard } from "@/components/looks/look-card";
import { LookVisual } from "@/components/shared/look-visual";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { useCreateSession, useDeleteSavedLook } from "@/lib/hooks/use-chat";
import { useDashboardSummary } from "@/lib/hooks/use-dashboard";
import { useAuthStore } from "@/lib/store/auth";

const CONSULTATION_BRIEFS = [
  {
    category: "Work & Executive",
    label: "Smart-Casual Presentation & Client Dinner",
    prompt: "Suggest an elevated smart-casual outfit with an unstructured charcoal blazer, fine knit, and clean sneakers.",
    time: "2 min brief",
  },
  {
    category: "Evening & Social",
    label: "Modern Cocktail / Art Gallery Opening",
    prompt: "Curate a contemporary evening look featuring tailored monochrome layers and Italian leather boots under $300.",
    time: "Instant look",
  },
  {
    category: "Capsule Wardrobe",
    label: "Autumn 5-Piece Minimalist Capsule",
    prompt: "Build a versatile 5-piece capsule wardrobe in neutral olive, charcoal, and warm ecru for trans-seasonal weather.",
    time: "Wardrobe plan",
  },
  {
    category: "Weekend Travel",
    label: "Relaxed Off-Duty Travel & Brunch",
    prompt: "Style an effortless weekend travel look with a relaxed overshirt, boxy organic tee, and comfortable loafers.",
    time: "Staple pieces",
  },
];

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-96 w-full" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Skeleton className="h-48" />
        <Skeleton className="h-48" />
        <Skeleton className="h-48" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const summary = useDashboardSummary();
  const deleteLook = useDeleteSavedLook();
  const createSession = useCreateSession();

  const handleStartWithPrompt = (promptText: string) => {
    createSession.mutate(undefined, {
      onSuccess: (data) => {
        try {
          sessionStorage.setItem(`pending_prompt_${data.session.id}`, promptText);
        } catch {
          // ignore
        }
        router.push(`/stylist/${data.session.id}`);
      },
    });
  };

  const handleNewConversation = () => {
    createSession.mutate(undefined, {
      onSuccess: (data) => router.push(`/stylist/${data.session.id}`),
    });
  };

  if (summary.isError) {
    return (
      <ErrorState
        title="Could not load your atelier dashboard"
        onRetry={() => summary.refetch()}
      />
    );
  }

  if (summary.isPending || !summary.data) return <DashboardSkeleton />;

  const { stats, recentSavedLooks } = summary.data;
  const firstName = user?.firstName ?? "there";

  return (
    <div className="space-y-12">
      {/* Top Header */}
      <PageHeader
        eyebrow={`${greeting()} · SARTORIAL BRIEFING`}
        title={
          <span>
            Welcome, {firstName}. <span className="font-serif italic font-normal text-[#6B665F]">Your wardrobe intelligence is live.</span>
          </span>
        }
        description="Your AI stylist is calibrated with your taste preferences, seasonal color harmonies, and budget profile."
        actions={
          <button
            onClick={handleNewConversation}
            disabled={createSession.isPending}
            className="flex items-center gap-2 border border-[#141312] bg-[#141312] px-6 py-3 text-xs font-bold uppercase tracking-widest text-[#FAF8F5] transition-colors hover:bg-[#262422] disabled:opacity-50"
          >
            <Plus className="size-4" />
            <span>{createSession.isPending ? "Connecting…" : "Consult Stylist"}</span>
          </button>
        }
      />

      {/* Featured Editorial Look Specimen */}
      <div className="border border-[#141312] bg-[#FAF8F5] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between border-b border-[#E5E0D8] pb-4 mb-6 gap-2">
          <div className="flex items-center gap-2">
            <span className="size-2 bg-[#141312]" />
            <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#141312]">
              DAILY CURATION SPECIMEN
            </span>
          </div>
          <span className="font-mono text-[11px] text-[#6B665F] uppercase">
            CALIBRATED TO YOUR PROFILE
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Visual Curation */}
          <div className="lg:col-span-5 border border-[#E5E0D8] bg-white p-4">
            <LookVisual
              colors={["#141312", "#5C5855", "#FAF8F5"]}
              ratio="portrait"
              interactive
            />
            <div className="mt-3 flex items-center justify-between border-t border-[#E5E0D8] pt-2 text-[11px] font-mono text-[#6B665F]">
              <span>SPECIMEN #AT-2026</span>
              <span className="text-[#141312] font-semibold">ALL-DAY VERSATILITY</span>
            </div>
          </div>

          {/* Editorial Specs Breakdown */}
          <div className="lg:col-span-7 space-y-5">
            <div>
              <span className="inline-block border border-[#141312] px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider text-[#141312] mb-2">
                TRANS-SEASONAL STAPLE
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#141312]">
                Architectural Monochrome Tailoring
              </h2>
              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#524F4A] font-sans">
                Structured double-faced charcoal wool outerwear layered over a fine-gauge knit turtleneck, anchored with sharp pleated trousers and polished Chelsea boots.
              </p>
            </div>

            {/* Garment Composition List */}
            <div className="border-t border-[#E5E0D8] pt-4">
              <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#8C867D] mb-2.5">
                Garment Composition:
              </p>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between border-b border-[#E5E0D8]/60 pb-1.5">
                  <span className="font-bold text-[#141312]">Outerwear</span>
                  <span className="text-[#524F4A]">Unstructured Double-Faced Charcoal Overcoat</span>
                </div>
                <div className="flex justify-between border-b border-[#E5E0D8]/60 pb-1.5">
                  <span className="font-bold text-[#141312]">Base Layer</span>
                  <span className="text-[#524F4A]">Fine-Gauge Black Knit Turtleneck (100% Merino)</span>
                </div>
                <div className="flex justify-between border-b border-[#E5E0D8]/60 pb-1.5">
                  <span className="font-bold text-[#141312]">Trousers</span>
                  <span className="text-[#524F4A]">Pleated Relaxed-Taper Dark Grey Trousers</span>
                </div>
                <div className="flex justify-between border-b border-[#E5E0D8]/60 pb-1.5">
                  <span className="font-bold text-[#141312]">Footwear</span>
                  <span className="text-[#524F4A]">Black Box-Calf Leather Chelsea Boots</span>
                </div>
              </div>
            </div>

            {/* Action Triggers */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => handleStartWithPrompt("Style an outfit inspired by today's Architectural Monochrome Tailoring")}
                disabled={createSession.isPending}
                className="flex items-center gap-2 border border-[#141312] bg-[#141312] px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#FAF8F5] transition-colors hover:bg-[#262422]"
              >
                <Sparkles className="size-3.5" />
                <span>Style With This Concept</span>
              </button>
              <Link
                href="/looks"
                className="border border-[#141312] px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#141312] transition-colors hover:bg-[#141312] hover:text-[#FAF8F5]"
              >
                Browse Saved Looks
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Wardrobe Metrics Grid */}
      <div>
        <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-3 mb-6">
          <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-[#141312]">
            WARDROBE ACTIVITY OVERVIEW
          </h3>
          <span className="text-[11px] font-mono text-[#6B665F]">REAL-TIME SYNC</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 border-t border-l border-[#E5E0D8]">
          <Link
            href="/history"
            className="group border-r border-b border-[#E5E0D8] bg-[#FAF8F5] p-6 transition-colors hover:bg-[#F2ECE1]"
          >
            <div className="flex items-center justify-between text-xs text-[#6B665F]">
              <span className="font-mono uppercase font-bold text-[10px]">Styling Sessions</span>
              <MessagesSquare className="size-4 text-[#141312]" />
            </div>
            <p className="mt-4 font-display text-4xl font-bold text-[#141312]">{stats.sessions}</p>
            <p className="mt-2 text-xs text-[#6B665F] group-hover:text-[#141312] flex items-center gap-1">
              <span>View consultation history</span>
              <ArrowRight className="size-3 transition-transform group-hover:translate-x-1" />
            </p>
          </Link>

          <Link
            href="/stylist"
            className="group border-r border-b border-[#E5E0D8] bg-[#FAF8F5] p-6 transition-colors hover:bg-[#F2ECE1]"
          >
            <div className="flex items-center justify-between text-xs text-[#6B665F]">
              <span className="font-mono uppercase font-bold text-[10px]">Curated Recommendations</span>
              <Shirt className="size-4 text-[#141312]" />
            </div>
            <p className="mt-4 font-display text-4xl font-bold text-[#141312]">{stats.recommendations}</p>
            <p className="mt-2 text-xs text-[#6B665F] group-hover:text-[#141312] flex items-center gap-1">
              <span>Open AI stylist workspace</span>
              <ArrowRight className="size-3 transition-transform group-hover:translate-x-1" />
            </p>
          </Link>

          <Link
            href="/looks"
            className="group border-r border-b border-[#E5E0D8] bg-[#FAF8F5] p-6 transition-colors hover:bg-[#F2ECE1]"
          >
            <div className="flex items-center justify-between text-xs text-[#6B665F]">
              <span className="font-mono uppercase font-bold text-[10px]">Saved in Wardrobe</span>
              <Heart className="size-4 text-[#141312]" />
            </div>
            <p className="mt-4 font-display text-4xl font-bold text-[#141312]">{stats.savedLooks}</p>
            <p className="mt-2 text-xs text-[#6B665F] group-hover:text-[#141312] flex items-center gap-1">
              <span>Open digital lookbook</span>
              <ArrowRight className="size-3 transition-transform group-hover:translate-x-1" />
            </p>
          </Link>
        </div>
      </div>

      {/* Consultation Brief Launchers */}
      <div>
        <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-3 mb-6">
          <div className="flex items-center gap-2">
            <Compass className="size-4 text-[#141312]" />
            <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-[#141312]">
              INSTANT CONSULTATION BRIEFS
            </h3>
          </div>
          <span className="text-[11px] font-mono text-[#6B665F]">SELECT TO LAUNCH</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#E5E0D8]">
          {CONSULTATION_BRIEFS.map((brief) => (
            <button
              key={brief.label}
              type="button"
              onClick={() => handleStartWithPrompt(brief.prompt)}
              disabled={createSession.isPending}
              className="group text-left border-r border-b border-[#E5E0D8] bg-[#FAF8F5] p-6 flex flex-col justify-between transition-colors hover:bg-[#F2ECE1] disabled:opacity-50"
            >
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#8C867D] block mb-2">
                  {brief.category}
                </span>
                <h4 className="font-display text-base font-bold text-[#141312] group-hover:underline">
                  {brief.label}
                </h4>
              </div>

              <div className="mt-6 border-t border-[#E5E0D8]/60 pt-3 flex items-center justify-between text-xs text-[#6B665F]">
                <span>{brief.time}</span>
                <ArrowRight className="size-3.5 text-[#141312] transition-transform group-hover:translate-x-1" />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Wardrobe Highlights */}
      <div>
        <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-3 mb-6">
          <div className="flex items-center gap-2">
            <Bookmark className="size-4 text-[#141312]" />
            <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-[#141312]">
              RECENT WARDROBE SAVES
            </h3>
          </div>
          <Link
            href="/looks"
            className="text-xs font-bold uppercase tracking-wider text-[#141312] hover:underline"
          >
            View All ({recentSavedLooks.length})
          </Link>
        </div>

        {recentSavedLooks.length === 0 ? (
          <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-10 text-center">
            <Heart className="size-8 text-[#8C867D] mx-auto mb-3" />
            <h4 className="font-display text-lg font-bold text-[#141312]">Your lookbook is empty</h4>
            <p className="mt-1 max-w-sm mx-auto text-xs text-[#524F4A]">
              When your AI stylist generates an outfit you love, click the save button to build your personal lookbook.
            </p>
            <button
              onClick={handleNewConversation}
              className="mt-6 border border-[#141312] bg-[#141312] px-6 py-2.5 text-xs font-bold uppercase tracking-widest text-[#FAF8F5]"
            >
              Start Styling Now
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentSavedLooks.slice(0, 3).map((look) => (
              <LookCard
                key={look.id}
                look={look}
                onDelete={(id) => deleteLook.mutate(id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
