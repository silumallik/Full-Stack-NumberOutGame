import Redis from "ioredis";

let client;
export function getRedis() {
  if (!process.env.REDIS_URL) {
    if (process.env.NODE_ENV === "production") throw new Error("REDIS_URL is required in production");
    return null;
  }
  if (!client) {
    client = new Redis(process.env.REDIS_URL, {
      maxRetriesPerRequest: 2,
      enableReadyCheck: true,
      lazyConnect: true,
    });
    client.on("error", (error) => console.error("Redis connection error:", error.message));
  }
  return client;
}
