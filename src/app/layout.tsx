import type { Metadata } from "next";
import "./globals.css";
import Providers from "@/components/Providers";

export const metadata: Metadata = {
  title: "SlopChat — RANDOM Video Chat",
  description:
    "SlopChat is a neobrutalist Omegle-style random video chat. Sign in with Google, hit START, and talk to strangers.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-slopWhite font-grotesk text-slopBlack antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
  }
          
