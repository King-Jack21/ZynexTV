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

// Tambahin STUN Google + TURN OpenRelay
const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    {
      urls: "turn:openrelay.metered.ca:80",
      username: "openrelayproject",
      credential: "openrelayproject",
    },
    {
      urls: "turn:openrelay.metered.ca:443",
      username: "openrelayproject",
      credential: "openrelayproject",
    },
  ],
};

const MATCH_POLL_MS = 2000;
const SIGNAL_POLL_MS = 1500;
const CONNECT_TIMEOUT_MS = 20000; // Naikin ke 20 detik biar TURN server punya waktu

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

  // BUFFER ICE: Nampung ICE sebelum remoteDescription siap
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
    iceBufferRef.current = []; // clear buffer
  }, []);

  const callCleanup = useCallback(async (rid: string | null, uid: string | undefined) => {
    if (!rid || !uid) return;
    try { await postJSON("/api/cleanup", { roomId: rid, userId: uid }); } catch {}
  }, []);

  const joinQueue = useCallback(async () => {
    const uid = userIdRef.current;
    if (!uid) return;
    await postJSON("/api/match", { userId: uid });
  }, []);

  // Fungsi helper buat nge-flush ICE dari buffer ke PeerConnection
  const processIceCandidates = async (pc: RTCPeerConnection, candidates: RTCIceCandidateInit[]) => {
    for (const cand of candidates) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(cand));
      } catch (e) {
        console.warn("ICE add error", e);
      }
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
      if (remote) setRemoteStream(remote);
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") {
        setStatus("connected");
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
      } else if (pc.connectionState === "failed" || pc.connectionState === "disconnected") {
        setStatus("connecting");
      }
    };

    pcRef.current = pc;
    return pc;
  }, []);

  const pollSignal = useCallback(async (pc: RTCPeerConnection, rid: string, r: ChatRole) => {
    try {
      const res = await fetch(`/api/signal?roomId=${encodeURIComponent(rid)}&role=${r}`);
      const data: SignalPayload = await res.json();

      if (data.dead) {
        if (nextRef.current) void nextRef.current();
        return;
      }

      // SETUP SDP
      if (data.offer && r === "user2" && !pc.remoteDescription) {
        await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await postJSON("/api/signal", { roomId: rid, role: r, type: "answer", data: answer });
        
        // Setelah remoteDesc di-set, masukin ICE yang udah di-buffer
        if (iceBufferRef.current.length > 0) {
          await processIceCandidates(pc, iceBufferRef.current);
          iceBufferRef.current = [];
        }
      }

      if (data.answer && r === "user1" && !pc.remoteDescription) {
        await pc.setRemoteDescription(new RTCSessionDescription(data.answer));

        // Setelah remoteDesc di-set, masukin ICE yang udah di-buffer
        if (iceBufferRef.current.length > 0) {
          await processIceCandidates(pc, iceBufferRef.current);
          iceBufferRef.current = [];
        }
      }

      // KALO DAPET ICE BARU
      for (const candidate of data.ice) {
        if (pc.remoteDescription) {
          // Kalo remoteDesc udah ada, langsung masukin
          try { await pc.addIceCandidate(new RTCIceCandidate(candidate)); } catch {}
        } else {
          // Kalo belum, taro di buffer dulu
          iceBufferRef.current.push(candidate);
        }
      }
    } catch (e) {
      console.error("Signal poll error", e);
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
      const data = (await res.json()) as MatchPayload & { waiting?: boolean; paired?: boolean };

      if (data.roomId) {
        if (matchTimerRef.current) clearInterval(matchTimerRef.current);
        roomRef.current = data.roomId;
        roleRef.current = data.role;
        setRoomId(data.roomId);
        setRole(data.role);
        setStatus("connecting");
        await beginSignaling(data.roomId, data.role);
      }
    } catch {}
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
