import { NextResponse, type NextRequest } from "next/server";
import { redisQueue } from "@/lib/redis-queue";

/**
 * POST /api/match  { userId }
 * Joins the matchmaking queue (LPUSH "queue").
 *
 * GET  /api/match?userId=xxx
 * Polled by the client every 2s.
 *  1. Returns a pending match previously created for this user.
 *  2. Otherwise, if at least 2 users are queued, pops both, creates a
 *     roomId, stores a pending match for EACH user (so both pollers
 *     receive the room on their next tick), and returns waiting:true.
 */

const QUEUE_KEY = "queue";

function makeRoomId() {
  return `room_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { userId?: string };
    if (!body.userId) {
      return NextResponse.json({ error: "userId required" }, { status: 400 });
    }
    await redisQueue.lpush(QUEUE_KEY, body.userId);
    return NextResponse.json({ ok: true, queued: true });
  } catch (err) {
    return NextResponse.json({ error: "match queue failed" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get("userId");
  if (!userId) {
    return NextResponse.json({ error: "userId required" }, { status: 400 });
  }

  // 1. Pending match for this specific user?
  const pending = await redisQueue.get(`match:${userId}`);
  if (pending) {
    await redisQueue.del(`match:${userId}`);
    return NextResponse.json(pending);
  }

  // 2. Try to form a pair from the queue.
  const len = await redisQueue.llen(QUEUE_KEY);
  if (len >= 2) {
    const user1 = await redisQueue.lpop(QUEUE_KEY);
    const user2 = await redisQueue.lpop(QUEUE_KEY);

    if (user1 && user2) {
      const roomId = makeRoomId();
      const now = Date.now();

      await redisQueue.hset(`room:${roomId}:meta`, {
        user1,
        user2,
        createdAt: now,
        status: "active",
      });
      await redisQueue.set(`user:${user1}:room`, roomId);
      await redisQueue.set(`user:${user2}:room`, roomId);

      await redisQueue.set(`match:${user1}`, {
        roomId,
        role: "user1",
        peerId: user2,
      });
      await redisQueue.set(`match:${user2}`, {
        roomId,
        role: "user2",
        peerId: user1,
      });

      return NextResponse.json({ waiting: true, paired: true });
    }
  }

  return NextResponse.json({ waiting: true });
        }
      
