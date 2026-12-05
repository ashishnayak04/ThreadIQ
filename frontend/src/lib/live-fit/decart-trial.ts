import { API_BASE_URL, apiRequest } from "@/lib/api/client";

export type TrialConfig = { enabled: boolean; maxSeconds: number; rateMicros: number; model: string };
export type TrialEvent =
  | { type: "ready"; seconds: number }
  | { type: "answer"; sdp: string }
  | { type: "ice-candidate"; candidate: RTCIceCandidateInit | null }
  | { type: "ice-restart"; turn_config?: { server_url: string; username: string; credential: string } }
  | { type: "usage"; seconds?: number }
  | { type: "ended"; message: string; providerSeconds: number | null }
  | { type: "generation_started" }
  | { type: "set_image_ack"; success: boolean };

export const trialConfig = () => apiRequest<TrialConfig>("/live-experiment");

export async function openTrial(
  camera: MediaStream,
  image: string,
  seconds: number,
  signal: AbortSignal,
  onEvent: (event: TrialEvent) => void,
  onRemote: (stream: MediaStream) => void,
) {
  const { ticket } = await apiRequest<{ ticket: string }>("/live-experiment/tickets", { method: "POST", body: { consent: true, seconds } });
  signal.throwIfAborted();
  const url = new URL(`${API_BASE_URL.replace(/\/$/, "")}/live-experiment/stream`, window.location.href);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  const peer = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
  let socket: WebSocket;
  try { socket = new WebSocket(url, ["threadiq-live", `ticket.${ticket}`]); }
  catch (error) { peer.close(); throw error; }
  let closed = false;
  let incoming: RTCIceCandidateInit[] = [];
  let outgoing: (RTCIceCandidateInit | null)[] = [];
  let offerSent = false;
  let events = Promise.resolve();
  const send = (message: object) => {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
  };
  function close() {
    if (closed) return;
    closed = true;
    clearTimeout(connectLimit);
    send({ type: "end" });
    socket.close();
    peer.close();
    signal.removeEventListener("abort", close);
  }
  function fail(message: string) {
    if (closed) return;
    close();
    onEvent({ type: "ended", message, providerSeconds: null });
  }
  const connectLimit = window.setTimeout(() => fail("The live stream did not start."), 20_000);
  signal.addEventListener("abort", close, { once: true });
  peer.ontrack = (event) => {
    if (!closed && event.track.kind === "video") onRemote(event.streams[0] ?? new MediaStream([event.track]));
  };
  peer.onicecandidate = ({ candidate }) => {
    const value = candidate?.toJSON() ?? null;
    if (offerSent) send({ type: "ice-candidate", candidate: value });
    else outgoing.push(value);
  };
  peer.onconnectionstatechange = () => {
    if (peer.connectionState === "failed") fail("The video connection failed.");
  };
  for (const track of camera.getVideoTracks()) peer.addTrack(track, camera);

  async function sendOffer(iceRestart = false) {
    offerSent = false;
    outgoing = [];
    const offer = await peer.createOffer({ iceRestart });
    await peer.setLocalDescription(offer);
    send({ type: "offer", sdp: offer.sdp });
    offerSent = true;
    for (const candidate of outgoing) send({ type: "ice-candidate", candidate });
    outgoing = [];
  }

  socket.onerror = () => fail("Live signaling could not connect.");
  socket.onclose = () => fail("The live connection closed.");
  socket.onmessage = (event) => {
    events = events.then(async () => {
      if (closed || typeof event.data !== "string") return;
      const message = JSON.parse(event.data) as TrialEvent;
      switch (message.type) {
        case "ready":
          send({ type: "garment", image });
          await sendOffer();
          break;
        case "answer":
          await peer.setRemoteDescription({ type: "answer", sdp: message.sdp });
          for (const candidate of incoming) await peer.addIceCandidate(candidate);
          incoming = [];
          break;
        case "ice-candidate":
          if (message.candidate) {
            if (peer.remoteDescription && peer.signalingState === "stable") await peer.addIceCandidate(message.candidate);
            else incoming.push(message.candidate);
          }
          break;
        case "ice-restart":
          if (message.turn_config) {
            const { server_url, username, credential } = message.turn_config;
            peer.setConfiguration({ iceServers: [{ urls: server_url, username, credential }] });
          }
          await sendOffer(true);
          break;
        case "generation_started": clearTimeout(connectLimit); break;
        case "ended": close(); break;
      }
      onEvent(message);
    }).catch(() => fail("The live signaling response was unusable."));
  };

  return { close, switchGarment: (reference: string) => send({ type: "garment", image: reference }) };
}
