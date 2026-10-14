"use client";

import { motion } from "framer-motion";
import type { MessageRole } from "@/lib/api/types";
import { cn } from "@/lib/utils";

export function MessageBubble({
  role,
  content,
  failed,
}: {
  role: MessageRole;
  content: string;
  failed?: boolean;
}) {
  const isUser = role === "USER";

  if (isUser) {
    return (
      <div className="flex justify-end">
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className={cn(
            "max-w-[85%] sm:max-w-[75%] whitespace-pre-wrap break-words border border-[#141312] bg-[#141312] px-6 py-4 text-xs sm:text-sm leading-relaxed text-[#FAF8F5] shadow-xs font-sans",
            failed ? "opacity-60 border-[#9E2A1B]" : "",
          )}
        >
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#A39E93] mb-1.5 font-bold">
            YOU
          </div>
          {content}
        </motion.div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="flex items-start gap-4"
    >
      <div className="max-w-[95%] sm:max-w-[85%] whitespace-pre-wrap break-words border border-[#E5E0D8] bg-[#FAF8F5] p-6 text-xs sm:text-sm leading-relaxed text-[#141312] shadow-xs font-sans">
        <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-wider text-[#6B665F] mb-2 font-bold">
          <span className="size-1.5 bg-[#141312]" />
          <span>THREADIQ STYLIST</span>
        </div>
        {content}
      </div>
    </motion.div>
  );
}
