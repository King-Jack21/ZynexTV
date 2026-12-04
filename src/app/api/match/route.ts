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
    // Masukin ke antrean
    await redisQueue.lpush(QUEUE_KEY, body.userId);
    
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "queue failed" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get("userId");
  if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

  // 1. Cek apakah user ini udah punya tiket room
  const existingTicket = await redisQueue.get<string>(`ticket:${userId}`);
  if (existingTicket) {
    // Hapus tiketnya dari Redis (biar ga bisa diambil 2x)
    await redisQueue.del(`ticket:${userId}`);
    // Pastiin dia ga nyangkut di antrean
    await redisQueue.lrem(QUEUE_KEY, 0, userId);
    return NextResponse.json(JSON.parse(existingTicket));
  }

  // 2. Kalo belum punya tiket, coba tarik 2 orang dari antrean
  const len = await redisQueue.llen(QUEUE_KEY);
  if (len >= 2) {
    const user1 = await redisQueue.rpop<string>(QUEUE_KEY);
    const user2 = await redisQueue.rpop<string>(QUEUE_KEY);

    if (user1 && user2 && user1 !== user2) {
      const roomId = makeRoomId();
      const t1 = JSON.stringify({ roomId, role: "user1", peerId: user2 });
      const t2 = JSON.stringify({ roomId, role: "user2", peerId: user1 });

      // Simpan tiket buat dua-duanya di Redis
      await redisQueue.set(`ticket:${user1}`, t1);
      await redisQueue.set(`ticket:${user2}`, t2);

      // Siapa yang nge-hit GET ini, kita kasih tiketnya langsung.
      // Kalo dia user1, balikin t1. Kalo user2, balikin t2.
      if (userId === user1) {
        await redisQueue.del(`ticket:${user1}`);
        return NextResponse.json(JSON.parse(t1));
      } else if (userId === user2) {
        await redisQueue.del(`ticket:${user2}`);
        return NextResponse.json(JSON.parse(t2));
      } else {
        // Kalo ternyata userId yang nge-hit bukan bagian dari 2 orang ini
        // (misal ada 3 orang antre), balikin tiketnya ke Redis
        // dan return waiting.
        return NextResponse.json({ waiting: true });
      }
    } else {
      // Kalo user1 === user2, balikin ke antrean
      if (user1) await redisQueue.rpush(QUEUE_KEY, user1);
      if (user2) await redisQueue.rpush(QUEUE_KEY, user2);
    }
  }

  return NextResponse.json({ waiting: true });
        }
