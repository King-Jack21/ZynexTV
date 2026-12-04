"use client";

import { useEffect, useState } from "react";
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
  const [hasStarted, setHasStarted] = useState(false);

  const userId = session?.user?.id;
  const displayName = session?.user?.name ?? "YOU";
  const rtc = useWebRTC(userId);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
  }, [status, router]);

  const requestPermissions = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setPermissionGranted(true);
    } catch {
      alert("KAMERA/MIKROFON DITOLAK. TOLONG IZINKAN DI SETTING BROWSER LO.");
    }
  };

  const handleStart = async () => {
    if (!userId) {
      alert("ERROR: Session Google lo belum siap. Coba refresh halaman ini dulu.");
      return;
    }
    setHasStarted(true);
    await rtc.start();
  };

  const handleStop = async () => {
    await rtc.disconnect(); 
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
      <div className="flex h-[100dvh] items-center justify-center bg-slopCyan">
        <div className="h-10 w-10 animate-spin-hard border-4 border-black border-t-slopYellow" />
      </div>
    );
  }

  // 1. TAMPILAN WELCOME BORDER
  if (!permissionGranted) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-slopCyan p-4">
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

  // 2. TAMPILAN HALAMAN VIDEO
  return (
    <div className="relative flex h-[100dvh] flex-col overflow-hidden bg-black">
      
      {/* EFEK GARIS PINGGIR SELANG-SELING (BIRU & KUNING) */}
      <div className="pointer-events-none absolute inset-0 z-50 border-[6px] border-slopCyan mix-blend-difference" style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 100%)" }} />
      <div className="pointer-events-none absolute inset-0 z-40 border-[6px] border-slopYellow" style={{ clipPath: "polygon(100% 0, 0 0, 0 100%, 100% 100%)", borderTop: 'none', borderLeft: 'none' }} />
      
      {/* 
        Lebih rapi pakai box-shadow bertumpuk buat garis pinggir:
        border 6px cyan, shadow 6px kuning di dalamnya.
      */}
      <div className="pointer-events-none absolute inset-0 z-50 border-[6px] border-slopCyan shadow-[inset_0_0_0_6px_#FFDE00]" />

      <div className="relative flex flex-1 flex-col md:flex-row overflow-hidden">
        
        {/* LAYAR ATAS / KIRI: LAWAN BICARA */}
        <div 
          className="relative flex-1 bg-gray-900 overflow-hidden flex flex-col items-center justify-center border-b-4 md:border-b-0 md:border-r-4 border-black"
          {...(rtc.status === "connected" ? swipe : {})}
        >
          {rtc.remoteStream ? (
            <video
              autoPlay
              playsInline
              ref={(el) => { if (el) el.srcObject = rtc.remoteStream; }}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="text-center p-6 text-white/50 w-full h-full flex flex-col items-center justify-center">
              {rtc.status === "searching" && (
                <div className="flex flex-col items-center gap-4">
                  <div className="h-12 w-12 animate-spin-hard border-4 border-slopYellow border-t-black" />
                  <p className="font-mono text-sm font-bold uppercase tracking-widest text-white">Mencari Lawan...</p>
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

          {rtc.remoteStream && (
            <div className="absolute top-2 left-2 border-2 border-black bg-slopPink px-2 py-1 font-mono text-xs font-bold uppercase text-black z-10">
              Stranger
            </div>
          )}
        </div>

        {/* LAYAR BAWAH / KANAN: KAMERA KITA */}
        <div className="relative flex-1 bg-black overflow-hidden md:border-l-0 border-black">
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
          
          <div className="absolute top-2 left-2 border-2 border-black bg-slopCyan px-2 py-1 font-mono text-xs font-bold uppercase text-black z-10">
            Kamu
          </div>
          
          {rtc.status === "connecting" && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-10">
              <p className="border-2 border-black bg-slopYellow px-4 py-2 font-mono text-sm font-bold uppercase text-black animate-bounce-hard">
                Menghubungkan...
              </p>
            </div>
          )}
        </div>

      </div>

      {hasStarted && !chatOpen && (
        <div className="shrink-0 z-50 relative">
          <Controls
            status={rtc.status}
            micMuted={micMuted}
            chatOpen={chatOpen}
            onNext={() => void rtc.next()}
            onStop={() => void handleStop()}
            onToggleMic={toggleMic}
            onToggleChat={() => setChatOpen((v) => !v)}
          />
        </div>
      )}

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
