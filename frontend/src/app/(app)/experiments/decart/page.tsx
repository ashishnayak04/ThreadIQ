"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { preparePhoto } from "@/lib/prepare-photo";
import { openTrial, trialConfig } from "@/lib/live-fit/decart-trial";

function countFrames(video: HTMLVideoElement, update: () => void) {
  if (!video.requestVideoFrameCallback) return () => {};
  let handle = 0;
  const step = () => { update(); handle = video.requestVideoFrameCallback(step); };
  handle = video.requestVideoFrameCallback(step);
  return () => video.cancelVideoFrameCallback(handle);
}

export default function ManagedTrial() {
  const config = useQuery({ queryKey: ["decart-experiment"], queryFn: trialConfig, retry: false });
  const [consent, setConsent] = useState(false);
  const [duration, setDuration] = useState(20);
  const [file, setFile] = useState<File>();
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState("");
  const [waitingGarment, setWaitingGarment] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [numbers, setNumbers] = useState({ camera: 0, remote: 0, first: null as number | null, billed: null as number | null });
  const local = useRef<HTMLVideoElement>(null);
  const remote = useRef<HTMLVideoElement>(null);
  const active = useRef<{ abort: AbortController; cleanup: (() => void)[]; client?: Awaited<ReturnType<typeof openTrial>> }>(null);
  const limits = config.data;
  const seconds = Math.min(duration, limits?.maxSeconds ?? duration);

  const stop = useCallback((run = active.current) => {
    if (!run || active.current !== run) return;
    active.current = null;
    run.abort.abort();
    run.client?.close();
    run.cleanup.forEach((cleanup) => cleanup());
    if (local.current) local.current.srcObject = null;
    if (remote.current) remote.current.srcObject = null;
    setRunning(false);
    setWaitingGarment(false);
    setStreaming(false);
  }, []);

  useEffect(() => {
    const visibility = () => { if (document.hidden) stop(); };
    document.addEventListener("visibilitychange", visibility);
    return () => { document.removeEventListener("visibilitychange", visibility); stop(); };
  }, [stop]);

  async function reference(photo: File) {
    const prepared = await preparePhoto(photo);
    return prepared.dataUrl.split(",", 2)[1];
  }

  async function start() {
    if (!file || !consent || !limits?.enabled || active.current) return;
    const run = { abort: new AbortController(), cleanup: [] as (() => void)[], client: undefined as Awaited<ReturnType<typeof openTrial>> | undefined };
    active.current = run;
    const startedAt = performance.now();
    setRunning(true);
    setWaitingGarment(true);
    setNumbers({ camera: 0, remote: 0, first: null, billed: null });
    setMessage("Preparing the garment and opening the camera…");
    try {
      const image = await reference(file);
      run.abort.signal.throwIfAborted();
      const camera = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 }, facingMode: "user" }, audio: false });
      const stopTracks = () => camera.getTracks().forEach((track) => track.stop());
      if (run.abort.signal.aborted) { stopTracks(); return; }
      run.cleanup.push(stopTracks);
      let cameraFrames = 0, remoteFrames = 0;
      let first: number | null = null;
      if (local.current) {
        local.current.srcObject = camera;
        run.cleanup.push(countFrames(local.current, () => { cameraFrames++; }));
      }
      let lastTick = performance.now();
      const telemetry = window.setInterval(() => {
        const now = performance.now();
        const elapsed = (now - lastTick) / 1000;
        lastTick = now;
        const camera = cameraFrames / elapsed, remote = remoteFrames / elapsed;
        cameraFrames = 0;
        remoteFrames = 0;
        setNumbers((value) => ({ ...value, camera, remote, first }));
      }, 1000);
      run.cleanup.push(() => clearInterval(telemetry));
      let cancelRemote: (() => void) | undefined;
      run.cleanup.push(() => cancelRemote?.());
      run.client = await openTrial(camera, image, seconds, run.abort.signal, (event) => {
        if (run.abort.signal.aborted) return;
        if (event.type === "ready") setMessage("Connecting video…");
        if (event.type === "generation_started") { setMessage("Provider generation started"); setStreaming(true); }
        if (event.type === "usage" && event.seconds != null) setNumbers((value) => ({ ...value, billed: event.seconds! }));
        if (event.type === "set_image_ack") {
          setWaitingGarment(false);
          setMessage(event.success ? "Garment accepted by provider" : "Provider rejected the garment reference");
        }
        if (event.type === "ended") {
          setNumbers((value) => ({ ...value, first, billed: event.providerSeconds ?? value.billed }));
          setMessage(event.message);
          stop(run);
        }
      }, (stream) => {
        if (run.abort.signal.aborted || !remote.current) return;
        remote.current.srcObject = stream;
        cancelRemote?.();
        cancelRemote = countFrames(remote.current, () => { remoteFrames++; first ??= performance.now() - startedAt; });
      });
      if (run.abort.signal.aborted) run.client.close();
      camera.getVideoTracks()[0]?.addEventListener("ended", () => stop(run), { once: true });
    } catch (error) {
      if (!run.abort.signal.aborted) { setMessage(error instanceof Error ? error.message : "The trial could not start."); stop(run); }
    }
  }

  async function switchGarment() {
    const run = active.current;
    if (!run?.client || !file) return;
    setWaitingGarment(true);
    try {
      const image = await reference(file);
      if (active.current === run) run.client.switchGarment(image);
    } catch (error) {
      if (active.current === run) { setWaitingGarment(false); setMessage(error instanceof Error ? error.message : "Could not open this garment."); }
    }
  }

  return (
    <main className="mx-auto max-w-4xl space-y-5 px-4 py-8">
      <Link href="/try-on" className="text-sm underline">Back to the local fitting room</Link>
      <h1 className="text-2xl font-semibold">Managed try-on experiment</h1>
      {!limits?.enabled ? <p role="status">{config.isPending ? "Checking trial access…" : "Managed trials are disabled for this account."}</p> : <>
        <p className="text-sm">Starting sends your live video and the selected garment image to Decart. Audio is off. Use only media you have permission to share.</p>
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <label className="grid gap-1">Garment image<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setFile(event.target.files?.[0])} /></label>
          <label className="grid gap-1">Session seconds<input type="number" value={seconds} min={10} max={limits.maxSeconds} disabled={running} onChange={(event) => setDuration(event.target.valueAsNumber || 10)} className="w-24 rounded border p-2" /></label>
          <p>Reserved maximum ${(seconds * limits.rateMicros / 1_000_000).toFixed(2)}</p>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={consent} disabled={running} onChange={(event) => setConsent(event.target.checked)} />I agree to send my video and garment image to Decart for this trial.</label>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => void start()} disabled={running || !consent || !file || seconds < 10}>Start paid trial</Button>
          <Button variant="outline" onClick={() => { stop(); setMessage("Session ended"); }} disabled={!running}>End session</Button>
          <Button variant="outline" onClick={() => void switchGarment()} disabled={!streaming || waitingGarment || !file}>Apply selected garment</Button>
        </div>
      </>}
      <p role="status" className="text-sm">{message}</p>
      <div className={`grid gap-3 sm:grid-cols-2 ${running ? "" : "hidden"}`}>
        <div><p className="pb-1 text-sm">Camera</p><video ref={local} muted autoPlay playsInline className="aspect-video w-full rounded bg-black" /></div>
        <div><p className="pb-1 text-sm">Provider output</p><video ref={remote} muted autoPlay playsInline className="aspect-video w-full rounded bg-black" /></div>
      </div>
      <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        <div><dt>Camera</dt><dd>{numbers.camera.toFixed(1)} FPS</dd></div>
        <div><dt>Delivered output</dt><dd>{numbers.remote.toFixed(1)} FPS</dd></div>
        <div><dt>Start to first output</dt><dd>{numbers.first == null ? "—" : `${numbers.first.toFixed(0)} ms`}</dd></div>
        <div><dt>Reported generation time</dt><dd>{numbers.billed == null ? "—" : `${numbers.billed}s`}</dd></div>
      </dl>
      <p className="text-xs text-[#6b665f]">Delivered frames can include repeated output. This stream does not expose a unique generated-frame count.</p>
    </main>
  );
}
