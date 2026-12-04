import type { ReactNode } from "react";
import type { NBColor } from "./Button";

const colorClasses: Record<NBColor, string> = {
  yellow: "bg-slopYellow",
  cyan: "bg-slopCyan",
  pink: "bg-slopPink",
  lime: "bg-slopLime",
  black: "bg-black text-white",
  white: "bg-white text-black",
};

interface CardProps {
  color?: NBColor;
  className?: string;
  children: ReactNode;
}

export default function Card({ color = "white", className = "", children }: CardProps) {
  return (
    <div className={`border-4 border-black shadow-hard ${colorClasses[color]} ${className}`}>
      {children}
    </div>
  );
}
