"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useWebRTC } from "@/hooks/useWebRTC";
import { useSwipeLeft } from "@/hooks/useSwipe";
import ChatBox from "@/components/chat/ChatBox";
import Controls from "@/components/chat/Controls";
import Button from "@/components/ui/Button";

export default function AppPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [chatOpen, setChatOpen] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(false);
  
  // State untuk kontrol UI
  const [hasStarted, setHasStarted] = useState(false);

  const userId = session?.user?.id;
  const displayName = session?.user?.name ?? "YOU";
  const rtc = useWebRTC(userId);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
  }, [status, router]);

  // Minta izin kamera & mic manual sebelum masuk UI utama
  const requestPermissions = async () => {
    try {
      // Request awal untuk memicu popup browser
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      // Langsung matikan stream ini, karena nanti diurus sama useWebRTC
      stream.getTracks().forEach((t) => t.stop());
      setPermissionGranted(true);
    } catch {
      alert("KAMERA/MIKROFON DITOLAK. TOLONG IZINKAN DI SETTING BROWSER LO.");
    }
  };

  const handleStart = async () => {
    setHasStarted(true);
    await rtc.start();
  };

  const handleStop = async () => {
    await rtc.stop();
    setHasStarted(false);
  };

  const toggleMic = () => {
    const track = rtc.localStream?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setMicMuted(!track.enabled);
  };

  const swipe = useSwipeLeft(() => {
    if (rtc.status === "connected" || rtc.status === "connecting") {
      void rtc.next();
    }
  });

  if (status === "loading") {
    return (
      <div className="flex h-screen items-center justify-center bg-slopCyan">
        <div className="h-10 w-10 animate-spin-hard border-4 border-black border-t-slopYellow" />
      </div>
    );
  }

  // 1. TAMPILAN WELCOME BORDER (Sebelum izin kamera)
  if (!permissionGranted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slopCyan p-4">
        <div className="w-full max-w-lg border-4 border-black bg-white p-6 shadow-hard-lg md:p-10">
          <h1 className="text-3xl font-bold uppercase leading-tight md:text-4xl">
            Welcome to <span className="bg-slopYellow px-2">ZynexTV</span>
          </h1>
          <p className="mt-4 font-mono text-sm leading-relaxed text-black/80">
            Sebelum mulai, ZynexTV butuh akses ke <b>Kamera</b> dan <b>Mikrofon</b> lo. 
            Data video dan suara 100% peer-to-peer, nggak ada yang direkam.
          </p>

          <div className="mt-6 border-4 border-black bg-slopOff p-4">
            <p className="font-mono text-xs font-bold uppercase mb-2">// Izin Diperlukan:</p>
            <ul className="font-mono text-sm space-y-1">
              <li>✓ Kamera (Video)</li>
              <li>✓ Mikrofon (Audio)</li>
            </ul>
          </div>

          <Button
            onClick={requestPermissions}
            color="lime"
            className="mt-8 w-full py-4 text-xl"
          >
            Izinkan & Lanjutkan
          </Button>
        </div>
      </div>
    );
  }

  // 2. TAMPILAN HALAMAN VIDEO (Setelah izin)
  return (
    <div className="flex h-screen flex-col bg-black overflow-hidden">
      {/* AREA 2 LAYAR VIDEO (Tumpuk atas-bawah) */}
      <div className="relative flex-1 flex flex-col">
        
        {/* LAYAR ATAS: LAWAN BICARA */}
        <div 
          className="relative flex-1 bg-gray-900 border-b-4 border-black overflow-hidden flex flex-col items-center justify-center"
          {...(rtc.status === "connected" ? swipe : {})}
        >
          {/* Video Remote */}
          {rtc.remoteStream ? (
            <video
              autoPlay
              playsInline
              ref={(el) => { if (el) el.srcObject = rtc.remoteStream; }}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="text-center p-6 text-white/50">
              {rtc.status === "searching" && (
                <div className="flex flex-col items-center gap-4">
                  <div className="h-12 w-12 animate-spin-hard border-4 border-slopYellow border-t-black" />
                  <p className="font-mono text-sm font-bold uppercase tracking-widest">Mencari Lawan...</p>
                </div>
              )}
              {rtc.status === "idle" && !hasStarted && (
                <div className="flex flex-col items-center gap-6">
                  <p className="font-mono text-lg font-bold uppercase text-white">Siap Untuk Ngobrol?</p>
                  <Button onClick={handleStart} color="lime" className="px-12 py-5 text-2xl">
                    ▶ MULAI CARI
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Label Atas */}
          {rtc.remoteStream && (
            <div className="absolute top-2 left-2 border-2 border-black bg-slopPink px-2 py-1 font-mono text-xs font-bold uppercase text-black">
              Stranger
            </div>
          )}
        </div>

        {/* LAYAR BAWAH: KAMERA KITA */}
        <div className="relative flex-1 bg-black overflow-hidden border-b-4 border-black">
          {rtc.localStream ? (
            <video
              autoPlay
              playsInline
              muted
              ref={(el) => { if (el) el.srcObject = rtc.localStream; }}
              className="h-full w-full object-cover -scale-x-100"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-white/30 font-mono text-sm uppercase">
              Kamera Mati
            </div>
          )}
          
          <div className="absolute top-2 left-2 border-2 border-black bg-slopCyan px-2 py-1 font-mono text-xs font-bold uppercase text-black">
            Kamu
          </div>
          
          {/* Overlay Loading kalo lagi connecting */}
          {rtc.status === "connecting" && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <p className="border-2 border-black bg-slopYellow px-4 py-2 font-mono text-sm font-bold uppercase text-black animate-bounce-hard">
                Menghubungkan...
              </p>
            </div>
          )}
        </div>

      </div>

      {/* 3. CONTROL BAR (Bawah) */}
      {hasStarted && (
        <Controls
          status={rtc.status}
          micMuted={micMuted}
          chatOpen={chatOpen}
          onNext={() => void rtc.next()}
          onStop={() => void handleStop()}
          onToggleMic={toggleMic}
          onToggleChat={() => setChatOpen((v) => !v)}
        />
      )}

      {/* Chat Panel */}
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
