"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type ChatRole = "user1" | "user2";
export type ConnStatus = "idle" | "searching" | "connecting" | "connected" | "error";

interface MatchPayload {
  roomId: string;
  role: ChatRole;
  peerId: string;
}

interface SignalPayload {
  offer: RTCSessionDescriptionInit | null;
  answer: RTCSessionDescriptionInit | null;
  ice: RTCIceCandidateInit[];
  dead?: boolean;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    {
      urls: "turn:global.relay.metered.ca:80",
      username: "44133cdea375511a159c865b",
      credential: "azS3A+3giBYA61UM",
    },
    {
      urls: "turn:global.relay.metered.ca:443",
      username: "44133cdea375511a159c865b",
      credential: "azS3A+3giBYA61UM",
    },
    {
      urls: "turn:global.relay.metered.ca:443?transport=tcp",
      username: "44133cdea375511a159c865b",
      credential: "azS3A+3giBYA61UM",
    },
  ],
};

const MATCH_POLL_MS = 2000;
const SIGNAL_POLL_MS = 1500;
const CONNECT_TIMEOUT_MS = 20000;

async function postJSON(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json().catch(() => ({}));
}

export function useWebRTC(userId?: string) {
  const [status, setStatus] = useState<ConnStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [role, setRole] = useState<ChatRole | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const matchTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const signalTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  const roomRef = useRef<string | null>(null);
  const roleRef = useRef<ChatRole | null>(null);
  const userIdRef = useRef<string | undefined>(userId);
  const startedRef = useRef(false);
  const nextRef = useRef<(() => Promise<void>) | null>(null);
  const iceBufferRef = useRef<RTCIceCandidateInit[]>([]);

  userIdRef.current = userId;

  const clearTimers = useCallback(() => {
    if (matchTimerRef.current) { clearInterval(matchTimerRef.current); matchTimerRef.current = null; }
    if (signalTimerRef.current) { clearInterval(signalTimerRef.current); signalTimerRef.current = null; }
    if (timeoutRef.current) { clearTimeout(timeoutRef.current); timeoutRef.current = null; }
  }, []);

  const closePeer = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.close();
      pcRef.current = null;
    }
    iceBufferRef.current = [];
  }, []);

  const callCleanup = useCallback(async (rid: string | null, uid: string | undefined) => {
    if (!rid || !uid) return;
    try { await postJSON("/api/cleanup", { roomId: rid, userId: uid }); } catch {}
  }, []);

  const joinQueue = useCallback(async () => {
    const uid = userIdRef.current;
    if (!uid) {
      alert("HP INI GAGAL: userId kosong! (Session bermasalah)");
      return;
    }
    const res = await postJSON("/api/match", { userId: uid });
    console.log("Response dari API Match:", res); 
  }, []);

  const processIceCandidates = async (pc: RTCPeerConnection, candidates: RTCIceCandidateInit[]) => {
    for (const cand of candidates) {
      try { await pc.addIceCandidate(new RTCIceCandidate(cand)); } catch (e) { console.warn("ICE Error:", e); }
    }
  };

  const createPeer = useCallback((stream: MediaStream) => {
    const pc = new RTCPeerConnection(RTC_CONFIG);
    stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    pc.onicecandidate = (event) => {
      if (event.candidate && roomRef.current && roleRef.current) {
        void postJSON("/api/signal", { roomId: roomRef.current, role: roleRef.current, type: "ice", data: event.candidate.toJSON() });
      }
    };

    pc.ontrack = (event) => {
      const [remote] = event.streams;
      if (remote) {
        setRemoteStream(remote);
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") {
        setStatus("connected");
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
      } else if (pc.connectionState === "failed" || pc.connectionState === "disconnected") {
        console.log("WebRTC Failed/Disconnected, forcing next...");
        if (nextRef.current) void nextRef.current();
      }
    };

    pcRef.current = pc;
    return pc;
  }, []);

  const pollSignal = useCallback(async (pc: RTCPeerConnection, rid: string, r: ChatRole) => {
    try {
      const res = await fetch(`/api/signal?roomId=${encodeURIComponent(rid)}&role=${r}`);
      const data: SignalPayload = await res.json();

      // KALAU SERVER BILANG ROOM UDAH MATI ATAU GA ADA, LANGSUNG NEXT
      if (data.dead || (!data.offer && !data.answer && r === "user2")) {
        if (nextRef.current) void nextRef.current();
        return;
      }

      if (data.offer && r === "user2" && !pc.remoteDescription) {
        await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await postJSON("/api/signal", { roomId: rid, role: r, type: "answer", data: answer });
        
        if (iceBufferRef.current.length > 0) {
          await processIceCandidates(pc, iceBufferRef.current);
          iceBufferRef.current = [];
        }
      }

      if (data.answer && r === "user1" && !pc.remoteDescription) {
        await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
        
        if (iceBufferRef.current.length > 0) {
          await processIceCandidates(pc, iceBufferRef.current);
          iceBufferRef.current = [];
        }
      }

      if (data.ice.length > 0) {
        if (pc.remoteDescription) {
          await processIceCandidates(pc, data.ice);
        } else {
          iceBufferRef.current.push(...data.ice);
        }
      }
    } catch (e) {
      console.error("Signal Error:", e);
    }
  }, []);

  const beginSignaling = useCallback(
    async (rid: string, r: ChatRole) => {
      const stream = localStreamRef.current;
      if (!stream) return;

      const pc = createPeer(stream);
      if (r === "user1") {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await postJSON("/api/signal", { roomId: rid, role: r, type: "offer", data: offer });
      }

      if (signalTimerRef.current) clearInterval(signalTimerRef.current);
      signalTimerRef.current = setInterval(() => {
        if (pcRef.current) void pollSignal(pcRef.current, rid, r);
      }, SIGNAL_POLL_MS);

      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => {
        if (pcRef.current && pcRef.current.connectionState !== "connected") {
          if (nextRef.current) void nextRef.current();
        }
      }, CONNECT_TIMEOUT_MS);
    },
    [createPeer, pollSignal],
  );

  const pollMatch = useCallback(async () => {
    const uid = userIdRef.current;
    if (!uid) return;

    try {
      const res = await fetch(`/api/match?userId=${encodeURIComponent(uid)}`);
      const data = (await res.json()) as MatchPayload & { waiting?: boolean };

      if (data.roomId) {
        if (matchTimerRef.current) { clearInterval(matchTimerRef.current); matchTimerRef.current = null; }
        roomRef.current = data.roomId;
        roleRef.current = data.role;
        setRoomId(data.roomId);
        setRole(data.role);
        setStatus("connecting");
        await beginSignaling(data.roomId, data.role);
      } else {
        if (!matchTimerRef.current) {
          matchTimerRef.current = setInterval(() => void pollMatch(), MATCH_POLL_MS);
        }
      }
    } catch (e) {
      console.error("Poll error:", e);
    }
  }, [beginSignaling]);

  const next = useCallback(async () => {
    clearTimers();
    await callCleanup(roomRef.current, userIdRef.current);
    closePeer();

    roomRef.current = null;
    roleRef.current = null;
    setRemoteStream(null);
    setRoomId(null);
    setRole(null);
    setStatus("searching");
    
    await joinQueue();
    if (matchTimerRef.current) clearInterval(matchTimerRef.current);
    matchTimerRef.current = setInterval(() => void pollMatch(), MATCH_POLL_MS);
    await pollMatch();
  }, [clearTimers, callCleanup, closePeer, joinQueue, pollMatch]);

  nextRef.current = next;

  const start = useCallback(async () => {
    if (startedRef.current) return;
    setError(null);

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    } catch {
      setError("CAMERA/MIC BLOCKED.");
      setStatus("error");
      return;
    }

    startedRef.current = true;
    localStreamRef.current = stream;
    setLocalStream(stream);
    setStatus("searching");

    await joinQueue();
    if (matchTimerRef.current) clearInterval(matchTimerRef.current);
    matchTimerRef.current = setInterval(() => void pollMatch(), MATCH_POLL_MS);
    await pollMatch();
  }, [joinQueue, pollMatch]);

  const disconnect = useCallback(async () => {
    clearTimers();
    await callCleanup(roomRef.current, userIdRef.current);
    closePeer();

    roomRef.current = null;
    roleRef.current = null;
    setRemoteStream(null);
    setRoomId(null);
    setRole(null);
    setStatus("idle");
  }, [clearTimers, callCleanup, closePeer]);

  const stop = useCallback(async () => {
    clearTimers();
    await callCleanup(roomRef.current, userIdRef.current);
    closePeer();

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }

    startedRef.current = false;
    roomRef.current = null;
    roleRef.current = null;
    setLocalStream(null);
    setRemoteStream(null);
    setRoomId(null);
    setRole(null);
    setStatus("idle");
  }, [clearTimers, callCleanup, closePeer]);

  const clearError = useCallback(() => setError(null), []);

  useEffect(() => {
    return () => {
      clearTimers();
      closePeer();
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
    };
  }, [clearTimers, closePeer]);

  return { status, error, localStream, remoteStream, roomId, role, start, stop, disconnect, next, clearError };
}
