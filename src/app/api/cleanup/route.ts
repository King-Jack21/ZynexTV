import { NextResponse, type NextRequest } from "next/server";
import { redisQueue } from "@/lib/redis-queue";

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
        `room:${roomId}:hb`, // Hapus heartbeat
      );
    }

    if (userId) {
      await redisQueue.del(`user:${userId}:room`, `match:${userId}`);
      await redisQueue.lrem("queue", 0, userId);
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "cleanup failed" }, { status: 500 });
  }
}
