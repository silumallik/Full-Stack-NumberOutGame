import { ZodError } from "zod";
import { requireUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";

export function json(data, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

function diagnosticMessage(error) {
  const name = error?.name || "Error";
  const code = error?.codeName || error?.code;
  const detail = String(error?.message || "Unknown server error")
    .replace(/mongodb(?:\+srv)?:\/\/[^\s"'`]+/gi, "[MongoDB connection string]")
    .replace(/rediss?:\/\/[^\s"'`]+/gi, "[Redis connection string]")
    .slice(0, 300);
  return `${name}${code ? ` (${code})` : ""}: ${detail}`;
}

export function api(handler, { limit = 45, windowSeconds = 60 } = {}) {
  return async function route(request, context) {
    try {
      const { userId, user } = await requireUser();
      const rate = await rateLimit(`api:${userId}:${request.method}:${new URL(request.url).pathname}`, limit, windowSeconds);
      if (!rate.allowed) return json({ error: "Too many requests. Try again shortly." }, 429);
      return await handler(request, context, userId, user);
    } catch (error) {
      if (error instanceof ZodError) return json({ error: error.issues[0]?.message || "Invalid request" }, 400);
      const status = error.status || (error.code === 11000 ? 409 : 500);
      if (status >= 500) console.error("API error:", error);
      const message = error.code === 11000 ? "That request was already processed. Refresh and try again." : error.message;
      const safeMessage = status < 500
        ? message
        : process.env.NODE_ENV === "production"
          ? "Something went wrong. Please retry."
          : diagnosticMessage(error);
      return json({ error: safeMessage }, status);
    }
  };
}

export function emitRoom(roomId, event, data) {
  globalThis.__numberoutIo?.to(`room:${roomId}`).emit(event, data);
}

export function emitUser(userId, event, data) {
  globalThis.__numberoutIo?.to(`user:${userId}`).emit(event, data);
}
