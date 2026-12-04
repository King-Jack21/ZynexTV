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

    // Bersihin dulu kalo user ini nyangkut di antrean sebelumnya
    await redisQueue.lrem(QUEUE_KEY, 0, body.userId);
    
    // Masukin ke antrean (LPUSH)
    await redisQueue.lpush(QUEUE_KEY, body.userId);
    
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "queue failed" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get("userId");
  if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

  // 1. CEK TIKET: Apakah sistem udah narik user ini barengan sama orang lain?
  const ticketRaw = await redisQueue.get<string>(`ticket:${userId}`);
  if (ticketRaw) {
    // Kalo udah dapet tiket, hapus tiketnya dari Redis (biar ga dikasih 2x)
    await redisQueue.del(`ticket:${userId}`);
    // Pastiin dia udah ga ada di antrean
    await redisQueue.lrem(QUEUE_KEY, 0, userId);
    return NextResponse.json(JSON.parse(ticketRaw));
  }

  // 2. SISTEM NARIK 2 ORANG: Cek apakah ada minimal 2 orang di antrean
  const len = await redisQueue.llen(QUEUE_KEY);
  
  if (len >= 2) {
    // Ambil 2 orang dari antrean (RPOP = orang yang nunggu paling lama)
    const user1 = await redisQueue.rpop<string>(QUEUE_KEY);
    const user2 = await redisQueue.rpop<string>(QUEUE_KEY);

    if (user1 && user2 && user1 !== user2) {
      const roomId = makeRoomId();
      
      // Simpen info room (opsional buat logging)
      await redisQueue.hset(`room:${roomId}:meta`, { user1, user2, status: "active" });
      
      // Bikin tiket buat KEDUA user, simpen di Redis
      // Ini yang bikin mereka ditarik barengan
      await redisQueue.set(`ticket:${user1}`, JSON.stringify({ roomId, role: "user1", peerId: user2 }));
      await redisQueue.set(`ticket:${user2}`, JSON.stringify({ roomId, role: "user2", peerId: user1 }));

      // KARENA user1 (yang nge-poll saat ini) udah dapet tiket,
      // kita hapus tiket user1 dan langsung balikin ke dia.
      await redisQueue.del(`ticket:${user1}`);
      return NextResponse.json({ roomId, role: "user1", peerId: user2 });
    } else {
      // Kalo ternyata gagal (misal user1 === user2), balikin ke antrean
      if (user1) await redisQueue.rpush(QUEUE_KEY, user1);
      if (user2) await redisQueue.rpush(QUEUE_KEY, user2);
    }
  }

  // 3. Kalo antrean kosong atau belum ada 2 orang, suruh nunggu
  return NextResponse.json({ waiting: true });
  }
