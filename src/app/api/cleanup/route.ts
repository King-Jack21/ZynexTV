import { NextResponse, type NextRequest } from "next/server";
import { redisQueue } from "@/lib/redis-queue";

// Paksa Next.js biar API ini selalu dinamis (anti-cache)
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { roomId?: string; userId?: string };
    const { roomId, userId } = body;

    if (roomId) {
      await redisQueue.del(
        `sig:${roomId}:offer`,
        `sig:${roomId}:answer`,
        `sig:${roomId}:ice_user1`,
        `sig:${roomId}:ice_user2`,
        `chat:${roomId}`,
        `room:${roomId}:meta`,
        `room:${roomId}:hb`
      );
    }

    if (userId) {
      await redisQueue.del(`user:${userId}:room`, `match:${userId}`, `ticket:${userId}`);
      await redisQueue.lrem("queue", 0, userId);
    }

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: "cleanup failed", detail: e.message }, { status: 500 });
  }
}
