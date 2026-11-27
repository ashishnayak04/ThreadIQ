"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { toast } from "sonner";

import { API_BASE_URL } from "@/lib/api/client";
import type { SharedLookData } from "@/lib/api/studio";
import { BeforeAfterSlider } from "@/components/studio/before-after-slider";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";

export default function ShareLookPage() {
  const params = useParams<{ id: string }>();
  const shareId = params?.id;

  const [look, setLook] = useState<SharedLookData | null>(null);
  const [loading, setLoading] = useState(true);
  const [voted, setVoted] = useState<"wear" | "skip" | null>(null);

  useEffect(() => {
    if (!shareId) return;
    let active = true;
    fetch(`${API_BASE_URL}/studio/share/${shareId}`)
      .then((r) => r.json())
      .then((json: { success?: boolean; data?: SharedLookData }) => {
        if (active && json.success && json.data) setLook(json.data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [shareId]);

  const handleVote = async (vote: "wear" | "skip") => {
    if (!shareId || voted) return;
    try {
      const res = await fetch(`${API_BASE_URL}/studio/share/${shareId}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vote }),
      });
      const json = (await res.json()) as {
        success?: boolean;
        data?: { votes: { wear: number; skip: number } };
      };
      if (json.success && json.data) {
        setVoted(vote);
        setLook((prev) => (prev ? { ...prev, votes: json.data!.votes } : prev));
        toast.success("Vote recorded!");
      }
    } catch {
      toast.error("Could not submit vote");
    }
  };

  return (
    <main className="min-h-screen bg-[#FAF8F5] px-4 py-10 text-[#141312]">
      <div className="mx-auto max-w-lg space-y-6">
        <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-4">
          <Link href="/" aria-label="ThreadIQ Home">
            <Logo />
          </Link>
          <span className="text-[10px] font-mono uppercase tracking-widest text-[#6B665F]">
            Ask Friends
          </span>
        </div>

        {loading ? (
          <p className="py-16 text-center text-xs font-mono uppercase tracking-widest text-[#6B665F]">
            Loading look…
          </p>
        ) : !look ? (
          <div className="border border-[#E5E0D8] bg-white p-8 text-center">
            <p className="text-sm font-semibold">Shared look not found</p>
            <Link href="/try-on" className="mt-3 inline-block text-xs underline">
              Try ThreadIQ Studio
            </Link>
          </div>
        ) : (
          <div className="space-y-5 border border-[#E5E0D8] bg-white p-6">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-widest text-[#6B665F]">
                {look.occasion ? `Occasion: ${look.occasion}` : "Virtual Try-On Poll"}
              </p>
              <h1 className="mt-1 font-serif text-2xl">{look.title}</h1>
            </div>

            {look.beforeUrl ? (
              <BeforeAfterSlider beforeUrl={look.beforeUrl} afterUrl={look.afterUrl} />
            ) : (
              <div className="aspect-[3/4] overflow-hidden border border-[#E5E0D8] bg-[#F2ECE1]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={look.afterUrl} alt={look.title} className="h-full w-full object-cover" />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-2">
              <Button
                type="button"
                variant={voted === "wear" ? "default" : "outline"}
                disabled={voted !== null}
                onClick={() => void handleVote("wear")}
              >
                <ThumbsUp className="mr-2 size-4" />
                Wear It ({look.votes.wear})
              </Button>
              <Button
                type="button"
                variant={voted === "skip" ? "default" : "outline"}
                disabled={voted !== null}
                onClick={() => void handleVote("skip")}
              >
                <ThumbsDown className="mr-2 size-4" />
                Skip It ({look.votes.skip})
              </Button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
