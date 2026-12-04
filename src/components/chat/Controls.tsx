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
  status, micMuted, chatOpen, onNext, onStop, onToggleMic, onToggleChat,
}: ControlsProps) {
  const canNext = status === "connected";
  const canStop = status !== "idle";

  return (
    <div className="w-full border-t-4 border-black bg-white p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto flex max-w-md items-center justify-center gap-1.5 md:gap-2">
        <Button color="pink" onClick={onNext} disabled={!canNext} className="flex-col gap-0.5 px-3 py-1.5 text-[10px] md:px-4 md:py-2 md:text-xs">
          <span className="text-base md:text-lg">⇠</span><span>Next</span>
        </Button>
        <Button color="black" onClick={onStop} disabled={!canStop} className="flex-col gap-0.5 px-3 py-1.5 text-[10px] md:px-4 md:py-2 md:text-xs">
          <span className="text-base md:text-lg">■</span><span>Stop</span>
        </Button>
        <Button color="cyan" onClick={onToggleMic} disabled={!canStop} className="flex-col gap-0.5 px-3 py-1.5 text-[10px] md:px-4 md:py-2 md:text-xs">
          <span className="text-base md:text-lg">{micMuted ? "🔇" : "🎤"}</span><span>{micMuted ? "Unmute" : "Mute"}</span>
        </Button>
        <Button color="lime" onClick={onToggleChat} className="flex-col gap-0.5 px-3 py-1.5 text-[10px] md:px-4 md:py-2 md:text-xs">
          <span className="text-base md:text-lg">💬</span><span>Chat</span>
        </Button>
      </div>
    </div>
  );
}
