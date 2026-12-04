import React from "react";

type LogoProps = {
  variant?: "icon" | "full";
  className?: string;
};

export default function Logo({ variant = "full", className = "" }: LogoProps) {
  if (variant === "icon") {
    return (
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
      >
        <rect x="4" y="4" width="92" height="92" fill="#FFDE00" stroke="black" strokeWidth="8" />
        <path d="M25 25L75 75M75 25L25 75" stroke="black" strokeWidth="12" strokeLinecap="square" />
      </svg>
    );
  }

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-10 w-10 md:h-12 md:w-12"
      >
        <rect x="4" y="4" width="92" height="92" fill="#FFDE00" stroke="black" strokeWidth="8" />
        <path d="M25 25L75 75M75 25L25 75" stroke="black" strokeWidth="12" strokeLinecap="square" />
      </svg>
      <span className="text-2xl font-bold uppercase tracking-tighter md:text-3xl">
        Zynex<span className="text-slopCyan">TV</span>
      </span>
    </div>
  );
        }
