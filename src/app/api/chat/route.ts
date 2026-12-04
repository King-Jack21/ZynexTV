import { NextResponse, type NextRequest } from "next/server";
import { redisQueue } from "@/lib/redis-queue";

/**
 * Text chat over Redis polling.
 *
 * POST /api/chat  { roomId, userId, name, text }
 * Appends a message object to list chat:{roomId} (newest at the tail via RPUSH),
 * trimmed to the last 100 messages.
 *
 * GET /api/chat?roomId=xxx&lastId=yyy
 * Returns messages with id strictly greater than lastId (chronological order).
 */

export interface ChatMessage {
  id: string;
  roomId: string;
  userId: string;
  name: string;
  text: string;
  ts: number;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      roomId?: string;
      userId?: string;
      name?: string;
      text?: string;
    };

    if (!body.roomId || !body.userId || !body.text) {
      return NextResponse.json({ error: "roomId, userId and text required" }, { status: 400 });
    }

    const message: ChatMessage = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      roomId: body.roomId,
      userId: body.userId,
      name: body.name?.trim() || "STRANGER",
      text: body.text.slice(0, 500),
      ts: Date.now(),
    };

    await redisQueue.rpush(`chat:${body.roomId}`, JSON.stringify(message));
    await redisQueue.ltrim(`chat:${body.roomId}`, -100, -1);

    return NextResponse.json({ ok: true, message });
  } catch {
    return NextResponse.json({ error: "chat write failed" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const roomId = req.nextUrl.searchParams.get("roomId");
  const lastId = req.nextUrl.searchParams.get("lastId") ?? "";

  if (!roomId) {
    return NextResponse.json({ messages: [] });
  }

  const raw = await redisQueue.lrange<string>(`chat:${roomId}`, 0, -1);
  const all: ChatMessage[] = (raw ?? [])
    .map((line) => {
      try {
        return JSON.parse(line) as ChatMessage;
      } catch {
        return null;
      }
    })
    .filter((m): m is ChatMessage => m !== null);

  const messages = lastId ? all.filter((m) => m.id > lastId) : all.slice(-30);

  return NextResponse.json({ messages });
    }
