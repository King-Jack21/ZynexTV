import { Redis } from "@upstash/redis";

/**
 * Redis client #1 — AUTH ONLY.
 * NextAuth sessions, users, accounts and verification tokens live here.
 * Never use this client for matchmaking, signaling or chat.
 */
export const redisAuth = new Redis({
  url: process.env.UPSTASH_REDIS_AUTH_URL as string,
  token: process.env.UPSTASH_REDIS_AUTH_TOKEN as string,
});
