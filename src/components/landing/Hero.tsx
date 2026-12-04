"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { annotate } from "rough-notation";
import Button from "@/components/ui/Button";

export default function Hero() {
  const vantaEl = useRef<HTMLDivElement>(null);
  const randomWord = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let net: { destroy: () => void } | null = null;
    let cancelled = false;

    (async () => {
      const mod = await import("vanta/dist/vanta.net.min");
      if (cancelled || !vantaEl.current) return;
      net = mod.default({
        el: vantaEl.current,
        color: 0x00e5ff, // Cyan
        color2: 0xff90e8, // Pink
        backgroundColor: 0x000000, // Black
        points: 10,
        maxDistance: 22,
        spacing: 18,
      });
    })();

    return () => {
      cancelled = true;
      net?.destroy();
    };
  }, []);

  useEffect(() => {
    if (!randomWord.current) return;
    const annotation = annotate(randomWord.current, {
      type: "underline",
      color: "#FFDE00",
      strokeWidth: 6,
      iterations: 3,
      padding: 4,
    });
    annotation.show();
    return () => annotation.remove();
  }, []);

  return (
    <section ref={vantaEl} className="relative w-full overflow-hidden bg-black">
      {/* 
        Padding vertikal disesuaikan untuk mobile (py-16) 
        dan desktop (md:py-32) biar proporsional 
      */}
      <div className="relative z-10 mx-auto flex flex-col items-center justify-center px-4 py-16 text-center md:min-h-[85vh] md:px-6 md:py-32">
        
        <p className="mb-6 inline-block border-2 border-black bg-slopYellow px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest md:text-xs">
          // LOGIN WITH GOOGLE. TALK TO ANYONE.
        </p>

        {/* Font size di mobile dibikin text-5xl biar memenuhi layar */}
        <h1 className="text-5xl font-bold uppercase leading-[1.05] text-white sm:text-6xl md:text-7xl lg:text-8xl">
          Talk to{" "}
          <span ref={randomWord} className="text-slopYellow">
            Random
          </span>
          <br />
          Video Strangers
        </h1>

        <p className="mt-6 max-w-xs font-mono text-sm text-white/90 sm:max-w-xl md:text-base">
          ZynexTV pairs you with a live stranger in one click. Cam on, swipe left to
          skip, bounce between humans — no profiles, no feeds, no noise.
        </p>

        <div className="mt-10 flex w-full flex-col items-center gap-4 sm:flex-row sm:justify-center">
          <Link href="/login" className="w-full max-w-xs sm:w-auto">
            <Button color="yellow" className="w-full px-6 py-4 text-lg md:px-8 md:py-5 md:text-xl">
              Start Chatting
            </Button>
          </Link>
          <a href="#features" className="w-full max-w-xs sm:w-auto">
            <Button color="pink" className="w-full px-6 py-4 text-lg md:px-8 md:py-5 md:text-xl">
              How It Works
            </Button>
          </a>
        </div>

        {/* Badges dibuat wrap rata tengah */}
        <div className="mt-12 flex w-full flex-wrap justify-center gap-2 md:gap-3">
          <span className="border-2 border-black bg-slopCyan px-2.5 py-1 font-mono text-[10px] font-bold uppercase md:text-xs">
            1-Click Match
          </span>
          <span className="border-2 border-black bg-slopPink px-2.5 py-1 font-mono text-[10px] font-bold uppercase md:text-xs">
            Swipe To Next
          </span>
          <span className="border-2 border-black bg-slopLime px-2.5 py-1 font-mono text-[10px] font-bold uppercase md:text-xs">
            Text + Video
          </span>
          <span className="border-2 border-black bg-white px-2.5 py-1 font-mono text-[10px] font-bold uppercase md:text-xs">
            Free Forever
          </span>
        </div>
      </div>
    </section>
  );
}
