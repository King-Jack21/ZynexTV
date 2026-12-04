"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

export type NBColor = "yellow" | "cyan" | "pink" | "lime" | "black" | "white";

const colorClasses: Record<NBColor, string> = {
  yellow: "bg-slopYellow text-black",
  cyan: "bg-slopCyan text-black",
  pink: "bg-slopPink text-black",
  lime: "bg-slopLime text-black",
  black: "bg-black text-white",
  white: "bg-white text-black",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  color?: NBColor;
  children: ReactNode;
}

export default function Button({
  color = "yellow",
  className = "",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      className={`inline-flex items-center justify-center gap-2 border-4 border-black px-6 py-3 font-grotesk text-base font-bold uppercase tracking-wider shadow-hard transition-all duration-100 active:translate-x-1 active:translate-y-1 active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 ${colorClasses[color]} ${className}`}
    >
      {children}
    </button>
  );
}
