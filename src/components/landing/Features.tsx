"use client";

import { motion } from "framer-motion";
import Lottie from "lottie-react";
import Card from "@/components/ui/Card";
import { featureLottie } from "@/lib/lottie-data";

const features = [
  {
    title: "01 / MATCH INSTANTLY",
    body: "Hit START, grant camera access, and the Redis queue pairs you with the next available stranger. Polling keeps it alive on serverless infra.",
    accent: "cyan" as const,
    tag: "QUEUE ENGINE",
  },
  {
    title: "02 / SWIPE TO SKIP",
    body: "Swipe left on mobile or drag left on desktop to dump the current chat and jump to the next person. Big NEXT button included.",
    accent: "pink" as const,
    tag: "OMEGLE MECHANIC",
  },
  {
    title: "03 / TEXT + VIDEO",
    body: "Video pane up front, neobrutalist chat bubbles alongside. Messages sync through Redis polling while you keep the conversation flowing.",
    accent: "lime" as const,
    tag: "DUAL CHANNEL",
  },
];

export default function Features() {
  return (
    <section id="features" className="bg-slopWhite px-6 py-24">
      <div className="mx-auto max-w-5xl">
        <div className="mb-12 flex flex-col items-center text-center">
          <div className="mb-6 h-40 w-40">
            <Lottie animationData={featureLottie} loop autoplay />
          </div>
          <h2 className="text-3xl font-bold uppercase sm:text-5xl">
            Built For <span className="bg-slopYellow px-2">Chaotic</span> Chats
          </h2>
          <p className="mt-4 max-w-lg font-mono text-sm">
            Three brutalist mechanics. Zero filler. Here is exactly what happens when
            you press the button.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-3">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.45, delay: i * 0.12 }}
              whileHover={{ x: -6, y: -6 }}
            >
              <Card color={f.accent} className="h-full p-6">
                <p className="mb-4 inline-block border-2 border-black bg-white px-2 py-1 font-mono text-xs font-bold uppercase">
                  {f.tag}
                </p>
                <h3 className="text-xl font-bold uppercase">{f.title}</h3>
                <p className="mt-3 font-mono text-sm leading-relaxed">{f.body}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
