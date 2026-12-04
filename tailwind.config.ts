import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        slopYellow: "#FFDE00",
        slopCyan: "#00E5FF",
        slopPink: "#FF90E8",
        slopLime: "#00FF66",
        slopBlack: "#000000",
        slopWhite: "#FFFFFF",
        slopOff: "#F4F4F4",
      },
      fontFamily: {
        grotesk: ["var(--font-space-grotesk)", "system-ui", "sans-serif"],
        mono: ["var(--font-space-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        "hard-sm": "4px 4px 0px 0px rgba(0,0,0,1)",
        hard: "6px 6px 0px 0px rgba(0,0,0,1)",
        "hard-lg": "10px 10px 0px 0px rgba(0,0,0,1)",
        "hard-none": "0px 0px 0px 0px rgba(0,0,0,1)",
      },
      keyframes: {
        spinHard: {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
        marquee: {
          "0%": { transform: "translateX(0%)" },
          "100%": { transform: "translateX(-50%)" },
        },
        bounceHard: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-12px)" },
        },
      },
      animation: {
        "spin-hard": "spinHard 1s linear infinite",
        marquee: "marquee 18s linear infinite",
        "bounce-hard": "bounceHard 1.2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
