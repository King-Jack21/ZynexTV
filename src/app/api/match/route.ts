import { NextResponse, type NextRequest } from "next/server";
import { redisQueue } from "@/lib/redis-queue";

// Paksa Next.js biar API ini selalu dinamis (anti-cache)
export const dynamic = "force-dynamic";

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
    // Masukin ke antrean
    await redisQueue.lpush(QUEUE_KEY, body.userId);
    
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: "queue failed", detail: e.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const userId = req.nextUrl.searchParams.get("userId");
    if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

    // 1. Cek apa user udah dapet tiket
    const existingTicket = await redisQueue.get<string>(`ticket:${userId}`);
    if (existingTicket) {
      await redisQueue.del(`ticket:${userId}`);
      await redisQueue.lrem(QUEUE_KEY, 0, userId);
      return NextResponse.json(JSON.parse(existingTicket));
    }

    // 2. Cek isi antrean
    const queue = await redisQueue.lrange<string>(QUEUE_KEY, 0, -1);
    const isUserInQueue = queue.includes(userId);

    // 3. Kalo ada 2 orang, tarik mereka
    if (queue.length >= 2 && isUserInQueue) {
      const user1 = queue[0]; // yang masuk duluan
      const user2 = queue[1]; // yang masuk belakangan

      const roomId = makeRoomId();
      const t1 = JSON.stringify({ roomId, role: "user1", peerId: user2 });
      const t2 = JSON.stringify({ roomId, role: "user2", peerId: user1 });

      // Simpen tiket ke Redis
      await redisQueue.set(`ticket:${user1}`, t1);
      await redisQueue.set(`ticket:${user2}`, t2);

      // Hapus mereka dari antrean
      await redisQueue.lrem(QUEUE_KEY, 0, user1);
      await redisQueue.lrem(QUEUE_KEY, 0, user2);

      // Balikin tiket sesuai role user yang lagi nge-poll
      if (userId === user1) {
        await redisQueue.del(`ticket:${user1}`);
        return NextResponse.json(JSON.parse(t1));
      } else if (userId === user2) {
        await redisQueue.del(`ticket:${user2}`);
        return NextResponse.json(JSON.parse(t2));
      }
    }

    return NextResponse.json({ waiting: true });
  } catch (e: any) {
    return NextResponse.json({ error: "match get failed", detail: e.message }, { status: 500 });
  }
}
