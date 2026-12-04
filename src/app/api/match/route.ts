import { NextResponse, type NextRequest } from "next/server";
import { redisQueue } from "@/lib/redis-queue";

const QUEUE_KEY = "queue";
const LOCK_KEY = "match_lock";

function makeRoomId() {
  return `room_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { userId?: string };
    if (!body.userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

    // Bersihin dulu kalo user ini nyangkut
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

  // 1. Cek inbox user (kalo dia udah di-match sama orang lain)
  const pendingRaw = await redisQueue.get<string>(`match:${userId}`);
  if (pendingRaw) {
    await redisQueue.del(`match:${userId}`);
    // Hapus dia dari antrean biar ga dobel
    await redisQueue.lrem(QUEUE_KEY, 0, userId);
    return NextResponse.json(JSON.parse(pendingRaw));
  }

  // 2. Kunci antrean pake SET NX biar ga ada tabrakan antar request
  const lockAcquired = await redisQueue.set(LOCK_KEY, "1", { nx: true, ex: 3 });
  
  if (lockAcquired) {
    try {
      // Ambil 2 user teratas dari antrean
      const user1 = await redisQueue.rpop<string>(QUEUE_KEY);
      const user2 = await redisQueue.rpop<string>(QUEUE_KEY);

      if (user1 && user2 && user1 !== user2) {
        const roomId = makeRoomId();
        await redisQueue.hset(`room:${roomId}:meta`, { user1, user2, status: "active" });
        
        // Simpan ke inbox masing-masing
        await redisQueue.set(`match:${user1}`, JSON.stringify({ roomId, role: "user1", peerId: user2 }));
        await redisQueue.set(`match:${user2}`, JSON.stringify({ roomId, role: "user2", peerId: user1 }));

        // Kalau user1 adalah yang nge-poll, langsung hapus dari inbox & balikin datanya
        await redisQueue.del(`match:${user1}`);
        return NextResponse.json({ roomId, role: "user1", peerId: user2 });
      } else {
        // Kalau ternyata antrean ga cukup atau ada yang sama, balikin lagi
        if (user1) await redisQueue.rpush(QUEUE_KEY, user1);
        if (user2) await redisQueue.rpush(QUEUE_KEY, user2);
      }
    } finally {
      // Lepas kunci
      await redisQueue.del(LOCK_KEY);
    }
  }

  // 3. Kalau nggak dapet kunci (karena request lain lagi proses match), 
  // atau antrean emang kosong, suruh nunggu.
  return NextResponse.json({ waiting: true });
}
