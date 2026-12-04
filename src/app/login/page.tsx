"use client";

import { useEffect } from "react";
import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";

export default function LoginPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated") {
      router.push("/app");
    }
  }, [status, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slopCyan p-6">
      <div className="w-full max-w-md">
        <Card color="white" className="p-8">
          <p className="mb-2 font-mono text-xs font-bold uppercase">// Access gate</p>
          <h1 className="text-3xl font-bold uppercase leading-tight">
            Sign in to
            <br />
            <span className="bg-slopYellow px-2">SlopChat</span>
          </h1>
          <p className="mt-4 font-mono text-sm leading-relaxed">
            A Google account is required before you can enter the chat room. Your
            email is only used for the session — nothing is posted publicly.
          </p>

          <Button
            color="yellow"
            className="mt-8 w-full py-4 text-lg"
            onClick={() => signIn("google", { callbackUrl: "/app" })}
          >
            Sign in with Google
          </Button>

          <p className="mt-4 text-center font-mono text-xs uppercase">
            No account? Google sign-in creates one instantly.
          </p>
        </Card>

        <div className="mt-6 flex justify-center gap-3 font-mono text-xs font-bold uppercase">
          <span className="border-2 border-black bg-slopPink px-2 py-1">Secure OAuth</span>
          <span className="border-2 border-black bg-slopLime px-2 py-1">No passwords</span>
        </div>
      </div>
    </div>
  );
}
