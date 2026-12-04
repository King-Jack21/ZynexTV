"use client";

import Link from "next/link";
import { useLenis } from "@/hooks/useLenis";
import Hero from "@/components/landing/Hero";
import Features from "@/components/landing/Features";
import Button from "@/components/ui/Button";
import Logo from "@/components/ui/Logo";

export default function LandingPage() {
  useLenis();

  return (
    <main className="bg-slopWhite min-h-screen">
      {/* Brutalist Navbar with Logo */}
      <nav className="border-b-4 border-black bg-white px-4 py-3 flex items-center justify-between sticky top-0 z-50">
        <Link href="/">
          <Logo variant="full" />
        </Link>
        <Link href="/login">
          <Button color="cyan" className="px-4 py-2 text-sm md:text-base">
            Login
          </Button>
        </Link>
      </nav>

      <Hero />
      <Features />

      <section className="border-t-4 border-black bg-slopYellow px-4 py-16 md:py-24">
        <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
          <h2 className="text-4xl font-bold uppercase leading-none sm:text-6xl">
            Your Next Stranger Is One Click Away
          </h2>
          <p className="mt-6 max-w-md font-mono text-sm md:text-base">
            Sign in with Google, allow your camera, and press START. The queue does
            the rest.
          </p>
          <Link href="/login" className="mt-10 w-full max-w-xs">
            <Button color="black" className="w-full px-8 py-4 text-xl uppercase tracking-wider">
              Get In The Queue
            </Button>
          </Link>
        </div>
      </section>

      <footer className="border-t-4 border-black bg-black px-4 py-8 text-white">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-6 font-mono text-xs uppercase sm:flex-row">
          <Logo variant="full" className="[&_span]:text-white" />
          <span className="text-center sm:text-left">Random video chat · Zynex 2K26</span>
          <span className="text-center sm:text-right">Be kind. Skip fast.</span>
        </div>
      </footer>
    </main>
  );
}
