import { NextResponse, type NextRequest } from "next/server";
import { redisQueue } from "@/lib/redis-queue";

// Paksa Next.js biar API ini selalu dinamis (anti-cache)
export const dynamic = "force-dynamic";

type Role = "user1" | "user2";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { roomId?: string; role?: Role; type?: string; data?: unknown };
    const { roomId, role, type, data } = body;

    if (!roomId || !role || !type) return NextResponse.json({ error: "invalid" }, { status: 400 });

    // Heartbeat 20 detik biar room ga mati saat handshake
    await redisQueue.set(`room:${roomId}:hb`, "1", { ex: 20 });

    if (type === "offer") {
      await redisQueue.set(`sig:${roomId}:offer`, JSON.stringify(data));
    } else if (type === "answer") {
      await redisQueue.set(`sig:${roomId}:answer`, JSON.stringify(data));
    } else if (type === "ice") {
      await redisQueue.rpush(`sig:${roomId}:ice_${role}`, JSON.stringify(data));
    }

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: "signal post failed", detail: e.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const roomId = req.nextUrl.searchParams.get("roomId");
    const role = req.nextUrl.searchParams.get("role") as Role | null;

    if (!roomId || !role) return NextResponse.json({ offer: null, answer: null, ice: [], dead: true });

    const isAlive = await redisQueue.get(`room:${roomId}:hb`);
    if (!isAlive) return NextResponse.json({ dead: true });

    const peer = role === "user1" ? "user2" : "user1";

    const offerRaw = role === "user2" ? await redisQueue.get<string>(`sig:${roomId}:offer`) : null;
    const answerRaw = role === "user1" ? await redisQueue.get<string>(`sig:${roomId}:answer`) : null;
    
    // Ambil ICE pakai LPOP biar cuma dibaca sekali (ga dobel)
    const iceRaw: string[] = [];
    let iceItem = await redisQueue.lpop<string>(`sig:${roomId}:ice_${peer}`);
    while (iceItem) {
      iceRaw.push(iceItem);
      iceItem = await redisQueue.lpop<string>(`sig:${roomId}:ice_${peer}`);
    }

    const ice = iceRaw.map((c) => JSON.parse(c));

    return NextResponse.json({
      offer: offerRaw ? JSON.parse(offerRaw) : null,
      answer: answerRaw ? JSON.parse(answerRaw) : null,
      ice,
      dead: false,
    });
  } catch (e: any) {
    return NextResponse.json({ error: "signal get failed", detail: e.message }, { status: 500 });
  }
}
