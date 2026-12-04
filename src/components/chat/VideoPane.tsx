"use client";

import { useEffect, useRef, useState } from "react";
import type { SwipeHandlers } from "@/hooks/useSwipe";

interface VideoPaneProps {
  remoteStream: MediaStream | null;
  localStream: MediaStream | null;
  swipeHandlers: SwipeHandlers;
  active: boolean;
}

export default function VideoPane({
  remoteStream,
  localStream,
  swipeHandlers,
  active,
}: VideoPaneProps) {
  const remoteRef = useRef<HTMLVideoElement>(null);
  const localRef = useRef<HTMLVideoElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ mx: number; my: number; ox: number; oy: number } | null>(null);

  useEffect(() => {
    if (remoteRef.current) remoteRef.current.srcObject = remoteStream ?? null;
  }, [remoteStream]);

  useEffect(() => {
    if (localRef.current) localRef.current.srcObject = localStream ?? null;
  }, [localStream]);

  return (
    <div className="absolute inset-0">
      {/* Remote video — swipe / drag left to skip */}
      <div
        {...(active ? swipeHandlers : {})}
        className={`absolute inset-0 ${active ? "cursor-grab active:cursor-grabbing" : ""}`}
      >
        <video
          ref={remoteRef}
          autoPlay
          playsInline
          className="h-full w-full object-cover"
        />
        {!remoteStream && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black px-6 text-center">
            <div className="h-8 w-8 animate-spin-hard border-4 border-slopYellow border-t-black" />
            <p className="font-mono text-xs uppercase tracking-widest text-white/70">
              Waiting for stranger video…
            </p>
          </div>
        )}
      </div>

      {/* Local PiP — draggable */}
      {localStream && (
        <div
          className="absolute bottom-20 right-4 z-20 h-28 w-40 cursor-move touch-none border-4 border-black shadow-hard sm:bottom-24 sm:h-36 sm:w-52"
          style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { mx: e.clientX, my: e.clientY, ox: offset.x, oy: offset.y };
          }}
          onPointerMove={(e) => {
            if (!drag.current) return;
            setOffset({
              x: drag.current.ox + (e.clientX - drag.current.mx),
              y: drag.current.oy + (e.clientY - drag.current.my),
            });
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
        >
          <video
            ref={localRef}
            autoPlay
            playsInline
            muted
            className="h-full w-full -scale-x-100 object-cover"
          />
          <span className="absolute left-1 top-1 border-2 border-black bg-slopYellow px-1 font-mono text-[10px] font-bold uppercase">
            You
          </span>
        </div>
      )}
    </div>
  );
}
