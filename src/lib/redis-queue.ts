import { Redis } from "@upstash/redis";

/**
 * Redis client #2 — QUEUE / SIGNAL / CHAT.
 * Used exclusively for:
 *  - matchmaking queue list
 *  - room metadata
 *  - WebRTC SDP offers/answers and ICE candidate lists
 *  - text chat message lists
 */
export const redisQueue = new Redis({
  url: process.env.UPSTASH_REDIS_QUEUE_URL as string,
  token: process.env.UPSTASH_REDIS_QUEUE_TOKEN as string,
});
