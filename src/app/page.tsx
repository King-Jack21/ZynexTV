"use client";

import Link from "next/link";
import { useLenis } from "@/hooks/useLenis";
import Hero from "@/components/landing/Hero";
import Features from "@/components/landing/Features";
import Button from "@/components/ui/Button";

export default function LandingPage() {
  useLenis();

  return (
    <main className="bg-slopWhite">
      <Hero />
      <Features />

      <section className="border-t-4 border-black bg-slopYellow px-6 py-20">
        <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
          <h2 className="text-3xl font-bold uppercase sm:text-5xl">
            Your Next Stranger Is One Click Away
          </h2>
          <p className="mt-4 max-w-md font-mono text-sm">
            Sign in with Google, allow your camera, and press START. The queue does
            the rest.
          </p>
          <Link href="/login" className="mt-8">
            <Button color="black" className="px-10 py-4 text-xl">
              Get In The Queue
            </Button>
          </Link>
        </div>
      </section>

      <footer className="border-t-4 border-black bg-black px-6 py-8 text-white">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 font-mono text-xs uppercase sm:flex-row">
          <span className="font-bold text-slopYellow">ZYNEXCHAT © 2026</span>
          <span>Random video chat · ZYNEX 2K26</span>
          <span>Be kind. Skip fast.</span>
        </div>
      </footer>
    </main>
  );
}
