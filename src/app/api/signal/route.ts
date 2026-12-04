import { NextResponse, type NextRequest } from "next/server";
import { redisQueue } from "@/lib/redis-queue";

/**
 * WebRTC signaling over Redis polling (no WebSockets — Vercel serverless).
 *
 * POST /api/signal  { roomId, role: "user1"|"user2", type: "offer"|"answer"|"ice", data }
 *  - offer  -> sig:{roomId}:offer   (SDP offer JSON)
 *  - answer -> sig:{roomId}:answer  (SDP answer JSON)
 *  - ice    -> sig:{roomId}:ice_{role}  (ICE candidate list, own role)
 *
 * GET /api/signal?roomId=xxx&role=user1
 *  - user1 (offerer) reads the answer + user2's ICE candidates
 *  - user2 (answerer) reads the offer  + user1's ICE candidates
 * Read ICE candidates are deleted so they are not re-delivered.
 */

type Role = "user1" | "user2";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      roomId?: string;
      role?: Role;
      type?: "offer" | "answer" | "ice";
      data?: unknown;
    };

    const { roomId, role, type, data } = body;
    if (!roomId || !role || !type) {
      return NextResponse.json({ error: "roomId, role and type required" }, { status: 400 });
    }

    if (type === "offer") {
      await redisQueue.set(`sig:${roomId}:offer`, JSON.stringify(data));
    } else if (type === "answer") {
      await redisQueue.set(`sig:${roomId}:answer`, JSON.stringify(data));
    } else if (type === "ice") {
      await redisQueue.lpush(`sig:${roomId}:ice_${role}`, JSON.stringify(data));
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "signal write failed" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const roomId = req.nextUrl.searchParams.get("roomId");
  const role = req.nextUrl.searchParams.get("role") as Role | null;

  if (!roomId || !role) {
    return NextResponse.json({ offer: null, answer: null, ice: [] });
  }

  const peer: Role = role === "user1" ? "user2" : "user1";

  const [offerRaw, answerRaw, iceRaw] = await Promise.all([
    role === "user2" ? redisQueue.get<string>(`sig:${roomId}:offer`) : Promise.resolve(null),
    role === "user1" ? redisQueue.get<string>(`sig:${roomId}:answer`) : Promise.resolve(null),
    redisQueue.lrange<string>(`sig:${roomId}:ice_${peer}`, 0, -1),
  ]);

  const ice = (iceRaw ?? []).map((c) => {
    try {
      return JSON.parse(c);
    } catch {
      return null;
    }
  }).filter(Boolean);

  if (iceRaw && iceRaw.length > 0) {
    await redisQueue.del(`sig:${roomId}:ice_${peer}`);
  }

  return NextResponse.json({
    offer: offerRaw ? JSON.parse(offerRaw) : null,
    answer: answerRaw ? JSON.parse(answerRaw) : null,
    ice,
  });
}
