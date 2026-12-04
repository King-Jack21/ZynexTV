import { NextResponse } from "next/server";
import { redisQueue } from "@/lib/redis-queue";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await redisQueue.set("test_key", "hello dari redis");
    const val = await redisQueue.get("test_key");
    return NextResponse.json({ success: true, value: val });
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message });
  }
}
