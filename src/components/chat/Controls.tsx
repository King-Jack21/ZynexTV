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
  // Tombol Next cuma aktif kalau udah connected (biar nggak nge-skip pas masih loading)
  const canNext = status === "connected";
  const canStop = status !== "idle";

  return (
    <div className="z-30 w-full border-t-4 border-black bg-white p-3 pb-safe">
      <div className="mx-auto flex max-w-md items-center justify-between gap-2">
        <Button 
          color="pink" 
          onClick={onNext} 
          disabled={!canNext} 
          className="flex-1 flex-col gap-1 px-2 py-2 text-xs"
        >
          <span className="text-xl">⇠</span>
          <span>Next</span>
        </Button>
        
        <Button 
          color="black" 
          onClick={onStop} 
          disabled={!canStop} 
          className="flex-1 flex-col gap-1 px-2 py-2 text-xs"
        >
          <span className="text-xl">■</span>
          <span>Stop</span>
        </Button>
        
        <Button 
          color="cyan" 
          onClick={onToggleMic} 
          disabled={!canStop} 
          className="flex-1 flex-col gap-1 px-2 py-2 text-xs"
        >
          <span className="text-xl">{micMuted ? "🔇" : "🎤"}</span>
          <span>{micMuted ? "Unmute" : "Mute"}</span>
        </Button>
        
        <Button 
          color="lime" 
          onClick={onToggleChat} 
          className="flex-1 flex-col gap-1 px-2 py-2 text-xs"
        >
          <span className="text-xl">💬</span>
          <span>Chat</span>
        </Button>
      </div>
    </div>
  );
}
