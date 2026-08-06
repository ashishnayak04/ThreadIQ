"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";

import { ChatComposer } from "@/components/chat/chat-composer";
import { SuggestedPrompts } from "@/components/chat/suggested-prompts";
import { useCreateSession, useSendMessage } from "@/lib/hooks/use-chat";

export default function StylistPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const createSession = useCreateSession();
  const sendMessage = useSendMessage();
  const startedRef = useRef(false);
  const [busy, setBusy] = useState(false);

  const startConversation = (content: string) => {
    setBusy(true);
    createSession.mutate(undefined, {
      onSuccess: (data) => {
        const sessionId = data.session.id;
        sendMessage.mutate(
          { sessionId, content, clientMessageId: crypto.randomUUID() },
          {
            onSettled: () => router.replace(`/stylist/${sessionId}`),
          },
        );
      },
    });
  };

  useEffect(() => {
    const prompt = searchParams.get("prompt");
    if (prompt && !startedRef.current) {
      startedRef.current = true;
      startConversation(prompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const pending = busy || createSession.isPending || sendMessage.isPending;

  return (
    <div className="flex min-h-[calc(100dvh-4rem)] flex-col items-center justify-center px-4 pb-28 pt-16 lg:h-dvh lg:pb-0 lg:pt-0">
      <div className="mx-auto w-full max-w-3xl text-center">
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="text-xs font-semibold uppercase tracking-[0.2em] text-sage-600"
        >
          Your personal AI stylist
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
          className="mt-3 font-display text-4xl font-semibold leading-[1.1] tracking-tight text-balance sm:text-5xl"
        >
          What can I help you{" "}
          <span className="italic text-sage-600">wear</span> today?
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto mt-4 max-w-lg text-balance text-sm leading-relaxed text-muted-foreground sm:text-base"
        >
          Tell me the occasion, the vibe, or just how you're feeling — I'll style you from your
          wardrobe and preferences.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="mt-10"
        >
          <ChatComposer onSubmit={startConversation} pending={pending} />
        </motion.div>
      </div>

      <div className="mx-auto mt-12 w-full max-w-4xl">
        <p className="mb-4 text-center text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          Or start with an idea
        </p>
        <SuggestedPrompts
          onSelect={(prompt) => {
            if (!pending) startConversation(prompt);
          }}
        />
      </div>
    </div>
  );
}
