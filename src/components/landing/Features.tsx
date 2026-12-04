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
    <section id="features" className="bg-slopWhite px-4 py-20 md:px-6 md:py-28">
      <div className="mx-auto max-w-5xl">
        <div className="mb-12 flex flex-col items-center text-center">
          <div className="mb-6 h-32 w-32 md:h-40 md:w-40">
            <Lottie animationData={featureLottie} loop autoplay />
          </div>
          <h2 className="text-4xl font-bold uppercase leading-tight sm:text-5xl">
            Built For <span className="bg-slopYellow px-2 shadow-hard-sm border-2 border-black inline-block -rotate-2">Chaotic</span> Chats
          </h2>
          <p className="mt-6 max-w-lg font-mono text-sm md:text-base">
            Three brutalist mechanics. Zero filler. Here is exactly what happens when
            you press the button.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3 md:gap-8">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.4, delay: i * 0.1, ease: "easeOut" }}
              whileHover={{ x: -4, y: -4, transition: { duration: 0.1 } }}
              className="h-full"
            >
              <Card color={f.accent} className="flex h-full flex-col p-6 md:p-8">
                <p className="mb-4 inline-block self-start border-2 border-black bg-white px-2 py-1 font-mono text-xs font-bold uppercase">
                  {f.tag}
                </p>
                <h3 className="text-2xl font-bold uppercase md:text-xl lg:text-2xl">{f.title}</h3>
                <p className="mt-4 font-mono text-sm leading-relaxed">{f.body}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
