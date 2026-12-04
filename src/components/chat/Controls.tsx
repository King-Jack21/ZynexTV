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
  const canNext = status === "connected";
  const canStop = status !== "idle";

  return (
    <div className="w-full border-t-4 border-black bg-white p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:p-4">
      {/* 
        Pake grid 4 kolom biar rapi. 
        Gap dikecilin di mobile (gap-1) biar ga meluber.
      */}
      <div className="mx-auto grid max-w-sm grid-cols-4 gap-1 md:max-w-md md:gap-2">
        <Button 
          color="pink" 
          onClick={onNext} 
          disabled={!canNext} 
          className="flex-col gap-1 px-0 py-2 text-[9px] md:text-xs"
        >
          <span className="text-lg md:text-xl">⇠</span>
          <span>Next</span>
        </Button>
        
        <Button 
          color="black" 
          onClick={onStop} 
          disabled={!canStop} 
          className="flex-col gap-1 px-0 py-2 text-[9px] md:text-xs"
        >
          <span className="text-lg md:text-xl">■</span>
          <span>Stop</span>
        </Button>
        
        <Button 
          color="cyan" 
          onClick={onToggleMic} 
          disabled={!canStop} 
          className="flex-col gap-1 px-0 py-2 text-[9px] md:text-xs"
        >
          <span className="text-lg md:text-xl">{micMuted ? "🔇" : "🎤"}</span>
          <span>{micMuted ? "Unmute" : "Mute"}</span>
        </Button>
        
        <Button 
          color="lime" 
          onClick={onToggleChat} 
          className="flex-col gap-1 px-0 py-2 text-[9px] md:text-xs"
        >
          <span className="text-lg md:text-xl">💬</span>
          <span>Chat</span>
        </Button>
      </div>
    </div>
  );
          }
