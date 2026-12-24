"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaRegister() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);

  useEffect(() => {
    // In development mode, actively unregister any stale service workers
    // to prevent aggressive caching and eliminating the need for hard refreshes (Ctrl+Shift+R).
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      if (process.env.NODE_ENV !== "production") {
        navigator.serviceWorker.getRegistrations().then((registrations) => {
          for (const registration of registrations) {
            const worker = registration.active ?? registration.waiting ?? registration.installing;
            if (worker && new URL(worker.scriptURL).href === new URL("/sw.js", window.location.origin).href) {
              void registration.unregister();
            }
          }
        });
        if ("caches" in window) {
          caches.keys().then((names) => {
            for (const name of names) {
              if (name.startsWith("threadiq-")) void caches.delete(name);
            }
          });
        }
        return;
      }

      // 1. Register Service Worker in production only
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .then((reg) => {
          console.log("[PWA] Service Worker registered:", reg.scope);
        })
        .catch((err) => {
          console.warn("[PWA] Service Worker registration failed:", err);
        });
    }

    // 2. Capture install prompt (production)
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowInstallBanner(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`[PWA] Install prompt outcome: ${outcome}`);
    setDeferredPrompt(null);
    setShowInstallBanner(false);
  };

  if (!showInstallBanner) return null;

  return (
    <div className="fixed bottom-16 inset-x-4 z-50 md:bottom-6 md:right-6 md:left-auto md:max-w-sm rounded-2xl border border-border/80 bg-card/95 p-4 shadow-xl backdrop-blur-xl transition-all duration-300 animate-in fade-in slide-in-from-bottom-4">
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sage-900 text-sage-50 font-bold text-lg shadow-sm">
          T
        </div>
        <div className="flex-1 space-y-1">
          <h4 className="text-sm font-semibold leading-none text-foreground">Install ThreadIQ App</h4>
          <p className="text-xs text-muted-foreground leading-snug">
            Add ThreadIQ to your home screen for fast access and native mobile experience.
          </p>
        </div>
        <button
          onClick={() => setShowInstallBanner(false)}
          className="text-muted-foreground hover:text-foreground p-1 rounded-lg transition-colors"
          aria-label="Dismiss app install banner"
        >
          <X className="size-4" />
        </button>
      </div>
      <div className="mt-3 flex gap-2">
        <Button size="sm" className="w-full h-8 text-xs font-medium" onClick={handleInstallClick}>
          <Download className="size-3.5 mr-1.5" />
          Install App
        </Button>
      </div>
    </div>
  );
}
