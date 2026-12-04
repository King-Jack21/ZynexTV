"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useWebRTC } from "@/hooks/useWebRTC";
import { useSwipeLeft } from "@/hooks/useSwipe";
import VideoPane from "@/components/chat/VideoPane";
import ChatBox from "@/components/chat/ChatBox";
import Controls from "@/components/chat/Controls";
import Button from "@/components/ui/Button";

export default function AppPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [chatOpen, setChatOpen] = useState(false);
  const [micMuted, setMicMuted] = useState(false);

  const userId = session?.user?.id;
  const displayName = session?.user?.name ?? "YOU";
  const rtc = useWebRTC(userId);

  // Swipe / drag left on the remote video = NEXT.
  const swipe = useSwipeLeft(() => {
    if (rtc.status === "connected" || rtc.status === "connecting") {
      void rtc.next();
    }
  });

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
  }, [status, router]);

  const toggleMic = () => {
    const track = rtc.localStream?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setMicMuted(!track.enabled);
  };

  if (status === "loading") {
    return (
      <div className="flex h-screen items-center justify-center bg-slopCyan">
        <div className="h-10 w-10 animate-spin-hard border-4 border-black border-t-slopYellow" />
      </div>
    );
  }

  const inCall =
    rtc.status === "connected" || rtc.status === "connecting" || rtc.status === "searching";

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-black lg:flex-row">
      <div className="relative flex-1 overflow-hidden">
        {inCall && (
          <VideoPane
            remoteStream={rtc.remoteStream}
            localStream={rtc.localStream}
            swipeHandlers={swipe}
            active={rtc.status === "connected"}
          />
        )}

        {rtc.status === "idle" && (
          <StartScreen name={displayName} onStart={() => void rtc.start()} />
        )}

        {(rtc.status === "searching" || rtc.status === "connecting") && (
          <SearchingOverlay onStop={() => void rtc.stop()} />
        )}

        {rtc.error && (
          <ErrorToast
            message={rtc.error}
            onDismiss={rtc.clearError}
            onRetry={() => void rtc.start()}
          />
        )}

        {inCall && (
          <Controls
            status={rtc.status}
            micMuted={micMuted}
            chatOpen={chatOpen}
            onNext={() => void rtc.next()}
            onStop={() => void rtc.stop()}
            onToggleMic={toggleMic}
            onToggleChat={() => setChatOpen((v) => !v)}
          />
        )}
      </div>

      <ChatBox
        roomId={rtc.roomId}
        userId={userId}
        name={displayName}
        open={chatOpen}
        onClose={() => setChatOpen(false)}
      />
    </div>
  );
}

function StartScreen({ name, onStart }: { name: string; onStart: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center bg-slopOff px-6">
      <div className="w-full max-w-lg border-4 border-black bg-white p-8 text-center shadow-hard-lg">
        <p className="mb-2 font-mono text-xs font-bold uppercase">// Ready, {name}?</p>
        <h1 className="text-4xl font-bold uppercase leading-tight sm:text-5xl">
          Press <span className="bg-slopYellow px-2">Start</span>
        </h1>
        <p className="mt-4 font-mono text-sm leading-relaxed">
          Your camera and microphone will be requested. You will enter the queue and
          be paired with the next available stranger.
        </p>

        <Button color="lime" onClick={onStart} className="mt-8 w-full py-5 text-2xl">
          ▶ Start
        </Button>

        <div className="mt-6 grid grid-cols-3 gap-2 font-mono text-[10px] font-bold uppercase">
          <span className="border-2 border-black bg-slopCyan px-1 py-2">Cam On</span>
          <span className="border-2 border-black bg-slopPink px-1 py-2">Swipe = Skip</span>
          <span className="border-2 border-black bg-slopYellow px-1 py-2">Be Nice</span>
        </div>
      </div>
    </div>
  );
}

function SearchingOverlay({ onStop }: { onStop: () => void }) {
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-5 bg-black/80 px-6">
      <div className="h-14 w-14 animate-spin-hard border-4 border-slopYellow border-t-black" />
      <p className="text-center font-grotesk text-xl font-bold uppercase text-white sm:text-2xl">
        Searching for stranger…
      </p>
      <p className="font-mono text-xs uppercase text-white/60">Hold tight. Next human incoming.</p>
      <Button color="black" onClick={onStop} className="mt-2 border-white">
        ■ Stop Searching
      </Button>
    </div>
  );
}

function ErrorToast({
  message,
  onDismiss,
  onRetry,
}: {
  message: string;
  onDismiss: () => void;
  onRetry: () => void;
}) {
  return (
    <div className="absolute inset-x-4 top-4 z-40 border-4 border-black bg-slopPink p-4 shadow-hard">
      <p className="font-grotesk text-base font-bold uppercase">{message}</p>
      <div className="mt-3 flex gap-2">
        <Button color="yellow" onClick={onRetry} className="px-4 py-2 text-xs">
          Retry
        </Button>
        <Button color="white" onClick={onDismiss} className="px-4 py-2 text-xs">
          Dismiss
        </Button>
      </div>
    </div>
  );
}
