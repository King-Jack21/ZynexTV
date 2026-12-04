"use client";

import Button from "@/components/ui/Button";
import type { ConnStatus } from "@/hooks/useWebRTC";

interface ControlsProps {
  status: ConnStatus;
  micMuted: boolean;
  chatOpen: boolean;
  onNext: () => void;
  onStop: () => void;
  onToggleMic: () => void;
  onToggleChat: () => void;
}

export default function Controls({
  status,
  micMuted,
  chatOpen,
  onNext,
  onStop,
  onToggleMic,
  onToggleChat,
}: ControlsProps) {
  const canAct = status === "connected" || status === "connecting" || status === "searching";

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2 p-3">
      <p className="hidden font-mono text-[10px] font-bold uppercase tracking-widest text-white drop-shadow-[2px_2px_0_black] sm:block">
        Drag the video left to skip · swipe left on mobile
      </p>
      <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 border-4 border-black bg-white/95 p-2 shadow-hard">
        <Button color="pink" onClick={onNext} disabled={!canAct} className="px-4 py-2 text-sm">
          ⇠ Next
        </Button>
        <Button color="black" onClick={onStop} disabled={!canAct} className="px-4 py-2 text-sm">
          ■ Stop
        </Button>
        <Button color="cyan" onClick={onToggleMic} disabled={!canAct} className="px-4 py-2 text-sm">
          {micMuted ? "Mic: Off" : "Mic: On"}
        </Button>
        <Button color="lime" onClick={onToggleChat} className="px-4 py-2 text-sm">
          {chatOpen ? "Hide Chat" : "Chat"}
        </Button>
      </div>
    </div>
  );
}
