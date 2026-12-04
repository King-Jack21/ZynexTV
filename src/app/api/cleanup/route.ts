import { NextResponse, type NextRequest } from "next/server";
import { redisQueue } from "@/lib/redis-queue";

/**
 * POST /api/cleanup  { roomId, userId }
 * Deletes every Redis key belonging to the room and removes the user
 * from the matchmaking queue. Called on STOP and NEXT.
 */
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
      );
    }

    if (userId) {
      await redisQueue.del(`user:${userId}:room`, `match:${userId}`);
      // Remove every occurrence of this user from the queue list.
      await redisQueue.lrem("queue", 0, userId);
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "cleanup failed" }, { status: 500 });
  }
}
