"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type ChatRole = "user1" | "user2";
export type ConnStatus =
  | "idle"
  | "searching"
  | "connecting"
  | "connected"
  | "error";

interface MatchPayload {
  roomId: string;
  role: ChatRole;
  peerId: string;
}

interface SignalPayload {
  offer: RTCSessionDescriptionInit | null;
  answer: RTCSessionDescriptionInit | null;
  ice: RTCIceCandidateInit[];
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

const MATCH_POLL_MS = 2000;
const SIGNAL_POLL_MS = 1500;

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
  const roomRef = useRef<string | null>(null);
  const roleRef = useRef<ChatRole | null>(null);
  const userIdRef = useRef<string | undefined>(userId);
  const startedRef = useRef(false);

  userIdRef.current = userId;

  const clearMatchTimer = useCallback(() => {
    if (matchTimerRef.current) {
      clearInterval(matchTimerRef.current);
      matchTimerRef.current = null;
    }
  }, []);

  const clearSignalTimer = useCallback(() => {
    if (signalTimerRef.current) {
      clearInterval(signalTimerRef.current);
      signalTimerRef.current = null;
    }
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
    try {
      await postJSON("/api/cleanup", { roomId: rid, userId: uid });
    } catch {
      /* best effort */
    }
  }, []);

  const createPeer = useCallback((stream: MediaStream) => {
    const pc = new RTCPeerConnection(RTC_CONFIG);

    stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    pc.onicecandidate = (event) => {
      if (event.candidate && roomRef.current && roleRef.current) {
        void postJSON("/api/signal", {
          roomId: roomRef.current,
          role: roleRef.current,
          type: "ice",
          data: event.candidate.toJSON(),
        });
      }
    };

    pc.ontrack = (event) => {
      const [remote] = event.streams;
      if (remote) setRemoteStream(remote);
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") {
        setStatus("connected");
      } else if (
        pc.connectionState === "failed" ||
        pc.connectionState === "disconnected"
      ) {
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
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch {
          /* candidate arrived too early / after close — ignore */
        }
      }
    } catch {
      /* transient network error; retry next tick */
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

      clearSignalTimer();
      signalTimerRef.current = setInterval(() => {
        if (pcRef.current) void pollSignal(pcRef.current, rid, r);
      }, SIGNAL_POLL_MS);
    },
    [createPeer, pollSignal, clearSignalTimer],
  );

  const pollMatch = useCallback(async () => {
    const uid = userIdRef.current;
    if (!uid) return;

    try {
      const res = await fetch(`/api/match?userId=${encodeURIComponent(uid)}`);
      const data = (await res.json()) as MatchPayload & { waiting?: boolean; paired?: boolean };

      if (data.roomId) {
        clearMatchTimer();
        roomRef.current = data.roomId;
        roleRef.current = data.role;
        setRoomId(data.roomId);
        setRole(data.role);
        setStatus("connecting");
        await beginSignaling(data.roomId, data.role);
      }
    } catch {
      /* retry next tick */
    }
  }, [beginSignaling, clearMatchTimer]);

  const joinQueue = useCallback(async () => {
    const uid = userIdRef.current;
    if (!uid) return;
    await postJSON("/api/match", { userId: uid });
  }, []);

  const start = useCallback(async () => {
    if (startedRef.current) return;
    setError(null);

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
    } catch {
      setError("CAMERA BLOCKED. ENABLE IT TO CHAT.");
      setStatus("error");
      return;
    }

    startedRef.current = true;
    localStreamRef.current = stream;
    setLocalStream(stream);
    setStatus("searching");

    await joinQueue();
    clearMatchTimer();
    matchTimerRef.current = setInterval(() => void pollMatch(), MATCH_POLL_MS);
    await pollMatch();
  }, [clearMatchTimer, joinQueue, pollMatch]);

  /** NEXT: drop current peer, keep camera, re-enter the queue. */
  const next = useCallback(async () => {
    const rid = roomRef.current;
    const uid = userIdRef.current;

    clearSignalTimer();
    clearMatchTimer();
    await callCleanup(rid, uid);
    closePeer();

    roomRef.current = null;
    roleRef.current = null;
    setRoomId(null);
    setRole(null);
    setRemoteStream(null);
    setStatus("searching");

    await joinQueue();
    matchTimerRef.current = setInterval(() => void pollMatch(), MATCH_POLL_MS);
  }, [callCleanup, clearMatchTimer, clearSignalTimer, closePeer, joinQueue, pollMatch]);

  /** DISCONNECT: Drop peer & queue, but KEEP local camera/mic running. */
  const disconnect = useCallback(async () => {
    clearSignalTimer();
    clearMatchTimer();
    await callCleanup(roomRef.current, userIdRef.current);
    closePeer();

    roomRef.current = null;
    roleRef.current = null;
    setRemoteStream(null);
    setRoomId(null);
    setRole(null);
    setStatus("idle");
  }, [callCleanup, clearMatchTimer, clearSignalTimer, closePeer]);

  /** STOP: tear everything down, release the camera, back to the start screen. */
  const stop = useCallback(async () => {
    clearSignalTimer();
    clearMatchTimer();
    await callCleanup(roomRef.current, userIdRef.current);
    closePeer();

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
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
  }, [callCleanup, clearMatchTimer, clearSignalTimer, closePeer]);

  const clearError = useCallback(() => setError(null), []);

  // Tear down on unmount.
  useEffect(() => {
    return () => {
      clearMatchTimer();
      clearSignalTimer();
      closePeer();
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
        localStreamRef.current = null;
      }
    };
  }, [clearMatchTimer, clearSignalTimer, closePeer]);

  return {
    status,
    error,
    localStream,
    remoteStream,
    roomId,
    role,
    start,
    stop,
    disconnect, // <--- Export disconnect
    next,
    clearError,
  };
      }
