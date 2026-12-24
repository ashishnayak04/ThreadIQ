"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { tryOnApi, type CreateTryOnJobFields } from "@/lib/api/try-on";
import type { TryOnJob, TryOnJobStatus } from "@/lib/api/types";

export const tryOnKeys = {
  all: ["try-on"] as const,
  jobs: (page: number, status?: TryOnJobStatus) =>
    ["try-on", "jobs", page, status ?? "ALL"] as const,
  job: (id: string) => ["try-on", "job", id] as const,
  quota: ["try-on", "quota"] as const,
};

const TERMINAL: TryOnJobStatus[] = ["SUCCEEDED", "FAILED", "TIMED_OUT", "CANCELED"];

export function isTerminalJob(job: TryOnJob): boolean {
  return TERMINAL.includes(job.status);
}

export function useTryOnJobs(page = 1, status?: TryOnJobStatus, enabled = true) {
  return useQuery({
    queryKey: tryOnKeys.jobs(page, status),
    queryFn: () => tryOnApi.listJobs(page, 24, status),
    staleTime: 10_000,
    enabled,
  });
}

export function useTryOnQuota(enabled = true) {
  return useQuery({
    queryKey: tryOnKeys.quota,
    queryFn: () => tryOnApi.getQuota(),
    staleTime: 30_000,
    enabled,
  });
}

export function useTryOnJob(jobId: string | null) {
  const query = useQuery({
    queryKey: tryOnKeys.job(jobId ?? "none"),
    queryFn: () => tryOnApi.getJob(jobId as string),
    enabled: Boolean(jobId),
    staleTime: 0,
  });

  const status = query.data?.job.status;
  const polling =
    Boolean(jobId) && status !== undefined && !TERMINAL.includes(status) && typeof window !== "undefined";

  useEffect(() => {
    if (!polling) return;
    let delayMs = 2000;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const tick = async () => {
      if (cancelled) return;
      if (document.visibilityState === "visible") {
        await query.refetch();
      }
      if (cancelled) return;
      delayMs = Math.min(Math.round(delayMs * 1.5), 8000);
      timer = setTimeout(tick, delayMs);
    };

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        delayMs = 2000;
        void query.refetch();
      }
    };

    timer = setTimeout(tick, delayMs);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [polling, jobId, status]);

  return query;
}

export function useCreateTryOnJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      fields,
      personImage,
      garmentImage,
    }: {
      fields: CreateTryOnJobFields;
      personImage: File;
      garmentImage: File;
    }) => tryOnApi.createJob(fields, personImage, garmentImage),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: tryOnKeys.all });
    },
  });
}

export function useRetryTryOnJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (jobId: string) => tryOnApi.retryJob(jobId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: tryOnKeys.all });
    },
  });
}

export function useDeleteTryOnJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (jobId: string) => tryOnApi.deleteJob(jobId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: tryOnKeys.all });
    },
  });
}

export function useSaveTryOnResult() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ jobId, note }: { jobId: string; note?: string }) =>
      tryOnApi.saveResult(jobId, note),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["saved-looks"] });
      void qc.invalidateQueries({ queryKey: tryOnKeys.all });
    },
  });
}
