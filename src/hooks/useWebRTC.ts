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
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

const MATCH_POLL_MS = 2000;
const SIGNAL_POLL_MS = 1500;
const CONNECT_TIMEOUT_MS = 15000; // 15 detik batas toleransi nyangkut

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
    // searchForPeer dipanggil lewat pollMatch, jadi kita set timer & langsung poll
    matchTimerRef.current = setInterval(() => void pollMatchRef.current?.(), MATCH_POLL_MS);
    await pollMatchRef.current?.();
  }, [clearTimers, callCleanup, closePeer, joinQueue]);

  // Ref buat nyimpen fungsi pollMatch biar bisa dipanggil di dalem next (circular dependency)
  const pollMatchRef = useRef<(() => Promise<void>) | null>(null);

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

      // Kalo API bilang "dead" (timeout/ghost), paksa skip
      if (data.dead) {
        console.warn("Room dead, skipping...");
        void next();
        return;
      }

      if (r === "user2" && data.offer && !pc.remoteDescription) {
        await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await postJSON("/api/signal", { roomId: rid, role: r, type: "answer", data: answer });
      }

      if (r === "user1" && data.answer && !pc.remoteDescription) {
        await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
      }

      for (const candidate of data.ice) {
        try { await pc.addIceCandidate(new RTCIceCandidate(candidate)); } catch {}
      }
    } catch {}
  }, [next]);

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

      // Set timeout anti-nyangkut 15 detik
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => {
        if (pcRef.current && pcRef.current.connectionState !== "connected") {
          console.warn("Timeout handshake, skipping...");
          void next();
        }
      }, CONNECT_TIMEOUT_MS);
    },
    [createPeer, pollSignal, next],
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

  // Simpen ke ref biar bisa dipanggil sama 'next' dan 'start'
  pollMatchRef.current = pollMatch;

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
    matchTimerRef.current = setInterval(() => void pollMatchRef.current?.(), MATCH_POLL_MS);
    await pollMatchRef.current?.();
  }, [joinQueue]);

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
