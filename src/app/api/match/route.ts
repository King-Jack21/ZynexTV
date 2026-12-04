import { NextResponse, type NextRequest } from "next/server";
import { redisQueue } from "@/lib/redis-queue";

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
    
    // Bersihin sisa antrean user ini (kalo dia double click atau nyangkut)
    await redisQueue.lrem(QUEUE_KEY, 0, body.userId);
    
    // Masukin ke antrean (LPUSH biar yang terakhir masuk dapet duluan)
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

  // 1. Cek apakah user ini udah dapet jatah match dari user lain
  const pending = await redisQueue.get(`match:${userId}`);
  if (pending) {
    await redisQueue.del(`match:${userId}`);
    return NextResponse.json(pending);
  }

  // 2. Coba bentuk pasangan baru
  const len = await redisQueue.llen(QUEUE_KEY);
  if (len >= 2) {
    // Ambil 2 user dari antrean (RPOP = FIFO, yang paling lama nunggu dapet duluan)
    const user1 = await redisQueue.rpop<string>(QUEUE_KEY);
    const user2 = await redisQueue.rpop<string>(QUEUE_KEY);

    // Pastiin user1 dan user2 bukan orang yang sama (kalo user double click)
    if (user1 && user2 && user1 !== user2) {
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

      // Simpen match untuk KEDUA user
      await redisQueue.set(`match:${user1}`, JSON.stringify({
        roomId,
        role: "user1",
        peerId: user2,
      }));
      await redisQueue.set(`match:${user2}`, JSON.stringify({
        roomId,
        role: "user2",
        peerId: user1,
      }));

      return NextResponse.json({ waiting: true, paired: true });
    } else if (user1 === user2 && user2) {
      // Kalo ternyata sama, masukin balik 1 aja
      await redisQueue.lpush(QUEUE_KEY, user2);
    }
  }

  return NextResponse.json({ waiting: true });
                          }
