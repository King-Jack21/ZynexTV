"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { annotate } from "rough-notation";
import Button from "@/components/ui/Button";

export default function Hero() {
  const vantaEl = useRef<HTMLDivElement>(null);
  const randomWord = useRef<HTMLSpanElement>(null);

  // Vanta.net hero background ONLY — never reused elsewhere.
  useEffect(() => {
    let net: { destroy: () => void } | null = null;
    let cancelled = false;

    (async () => {
      const mod = await import("vanta/dist/vanta.net.min");
      if (cancelled || !vantaEl.current) return;
      net = mod.default({
        el: vantaEl.current,
        color: 0x00e5ff,
        color2: 0xff90e8,
        backgroundColor: 0x000000,
        points: 13,
        maxDistance: 20,
        spacing: 15,
      });
    })();

    return () => {
      cancelled = true;
      net?.destroy();
    };
  }, []);

  // Rough Notation on the hero title word ONLY.
  useEffect(() => {
    if (!randomWord.current) return;
    const annotation = annotate(randomWord.current, {
      type: "underline",
      color: "#FFDE00",
      strokeWidth: 5,
      iterations: 2,
      padding: 6,
    });
    annotation.show();
    return () => annotation.remove();
  }, []);

  return (
    <section ref={vantaEl} className="relative min-h-screen w-full overflow-hidden">
      <div className="relative z-10 mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-6 py-24 text-center">
        <p className="mb-6 inline-block border-2 border-black bg-slopYellow px-3 py-1 font-mono text-xs font-bold uppercase tracking-widest">
          // LOGIN WITH GOOGLE. TALK TO ANYONE.
        </p>

        <h1 className="text-4xl font-bold uppercase leading-[1.05] text-white sm:text-6xl lg:text-7xl">
          Talk to{" "}
          <span ref={randomWord} className="text-slopYellow">
            Random
          </span>
          <br />
          Video Strangers
        </h1>

        <p className="mt-6 max-w-xl font-mono text-sm text-white/80 sm:text-base">
          SlopChat pairs you with a live stranger in one click. Cam on, swipe left to
          skip, bounce between humans — no profiles, no feeds, no noise.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link href="/login">
            <Button color="yellow" className="px-8 py-4 text-xl">
              Start Chatting
            </Button>
          </Link>
          <a href="#features">
            <Button color="pink" className="px-8 py-4 text-xl">
              How It Works
            </Button>
          </a>
        </div>

        <div className="mt-14 flex flex-wrap justify-center gap-3">
          <span className="border-2 border-black bg-slopCyan px-3 py-1 font-mono text-xs font-bold uppercase">
            1-Click Match
          </span>
          <span className="border-2 border-black bg-slopPink px-3 py-1 font-mono text-xs font-bold uppercase">
            Swipe To Next
          </span>
          <span className="border-2 border-black bg-slopLime px-3 py-1 font-mono text-xs font-bold uppercase">
            Text + Video
          </span>
          <span className="border-2 border-black bg-white px-3 py-1 font-mono text-xs font-bold uppercase">
            Free Forever
          </span>
        </div>
      </div>
    </section>
  );
}
