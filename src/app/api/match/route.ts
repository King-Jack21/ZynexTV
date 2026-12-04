import { NextResponse, type NextRequest } from "next/server";
import { redisQueue } from "@/lib/redis-queue";

const QUEUE_KEY = "queue";

function makeRoomId() {
  return `room_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { userId?: string };
    if (!body.userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

    // Bersihin dulu kalo user ini nyangkut di antrean
    await redisQueue.lrem(QUEUE_KEY, 0, body.userId);
    await redisQueue.lpush(QUEUE_KEY, body.userId);
    
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "queue failed" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get("userId");
  if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

  // 1. Cek kalau user ini udah dapet jatah room dari user lain
  const pendingRaw = await redisQueue.get<string>(`match:${userId}`);
  if (pendingRaw) {
    await redisQueue.del(`match:${userId}`);
    return NextResponse.json(JSON.parse(pendingRaw));
  }

  // 2. Bentuk pasangan baru
  const len = await redisQueue.llen(QUEUE_KEY);
  if (len >= 2) {
    const user1 = await redisQueue.rpop<string>(QUEUE_KEY);
    const user2 = await redisQueue.rpop<string>(QUEUE_KEY);

    if (user1 && user2 && user1 !== user2) {
      const roomId = makeRoomId();
      
      await redisQueue.hset(`room:${roomId}:meta`, { user1, user2, status: "active" });
      
      // Simpan match buat user 1 dan user 2
      await redisQueue.set(`match:${user1}`, JSON.stringify({ roomId, role: "user1", peerId: user2 }));
      await redisQueue.set(`match:${user2}`, JSON.stringify({ roomId, role: "user2", peerId: user1 }));

      // Karena user1 (yang nge-poll saat ini) harus dapet langsung,
      // kita balikin data room user1, dan hapus pendingnya.
      await redisQueue.del(`match:${user1}`);
      return NextResponse.json({ roomId, role: "user1", peerId: user2 });
    }
  }

  return NextResponse.json({ waiting: true });
}
