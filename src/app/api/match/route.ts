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

  // 1. Cek Tiket
  const existingTicket = await redisQueue.get<string>(`ticket:${userId}`);
  if (existingTicket) {
    await redisQueue.del(`ticket:${userId}`);
    await redisQueue.lrem(QUEUE_KEY, 0, userId);
    return NextResponse.json(JSON.parse(existingTicket));
  }

  // 2. Kalo ga ada tiket, cek apakah ada 2 orang di antrean.
  // Kita pake LRANGE biar liat isi antrean tanpa ngehapus dulu.
  const queue = await redisQueue.lrange<string>(QUEUE_KEY, 0, -1);
  
  // Cari apakah userId ini ada di antrean
  const isUserInQueue = queue.includes(userId);

  if (queue.length >= 2 && isUserInQueue) {
    const user1 = queue[0]; // Yang masuk duluan
    const user2 = queue[1]; // Yang masuk belakangan

    const roomId = makeRoomId();
    const t1 = JSON.stringify({ roomId, role: "user1", peerId: user2 });
    const t2 = JSON.stringify({ roomId, role: "user2", peerId: user1 });

    // Simpan tiket buat dua-duanya
    await redisQueue.set(`ticket:${user1}`, t1);
    await redisQueue.set(`ticket:${user2}`, t2);

    // Hapus mereka berdua dari antrean
    await redisQueue.lrem(QUEUE_KEY, 0, user1);
    await redisQueue.lrem(QUEUE_KEY, 0, user2);

    // Balikin tiket buat yang lagi nge-poll
    if (userId === user1) {
      await redisQueue.del(`ticket:${user1}`);
      return NextResponse.json(JSON.parse(t1));
    } else if (userId === user2) {
      await redisQueue.del(`ticket:${user2}`);
      return NextResponse.json(JSON.parse(t2));
    }
  }

  return NextResponse.json({ waiting: true });
}
