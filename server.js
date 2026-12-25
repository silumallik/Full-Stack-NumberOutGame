import "./lib/load-env.js";
import http from "node:http";
import next from "next";
import { Server as SocketServer } from "socket.io";
import { verifyToken } from "@clerk/backend";
import { createClient } from "redis";
import { createAdapter } from "@socket.io/redis-adapter";
import { connectDB } from "./lib/db.js";
import { rateLimit } from "./lib/rate-limit.js";
import Room from "./models/Room.js";
import Player from "./models/Player.js";

const dev = process.env.NODE_ENV !== "production";
const hostname = "0.0.0.0";
const configuredPort = process.env.PORT ? Number(process.env.PORT) : 3000;
const port = Number.isInteger(configuredPort) && configuredPort >= 1 && configuredPort <= 65535
  ? configuredPort
  : 3000;
if (port !== configuredPort) {
  console.warn(`Invalid PORT value; using ${port}. Valid port numbers are 1–65535.`);
}
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

await app.prepare();
if (process.env.MONGODB_URI) {
  void connectDB().catch((error) => console.error("NUMBEROUT database is not ready:", error.message));
} else {
  console.warn("NUMBEROUT is running without MongoDB. Set MONGODB_URI in .env.local before using game features.");
}
const server = http.createServer((req, res) => handle(req, res));
const fallbackOrigin = `http://localhost:${port}`;
let origin = fallbackOrigin;
if (process.env.APP_URL) {
  try {
    const configuredOrigin = new URL(process.env.APP_URL);
    if (!['http:', 'https:'].includes(configuredOrigin.protocol)
      || configuredOrigin.pathname !== "/"
      || configuredOrigin.search
      || configuredOrigin.hash) {
      throw new Error("APP_URL must be an origin without a path, query, or fragment");
    }
    const localHost = configuredOrigin.hostname === "localhost" || configuredOrigin.hostname === "127.0.0.1";
    if (dev && localHost && configuredOrigin.port && Number(configuredOrigin.port) !== port) {
      console.warn(`APP_URL port does not match the dev server; using ${fallbackOrigin}.`);
    } else {
      origin = configuredOrigin.origin;
    }
  } catch (error) {
    console.warn(`Invalid APP_URL; using ${fallbackOrigin}: ${error.message}`);
  }
}
const allowedOrigins = dev
  ? [...new Set([origin, fallbackOrigin, `http://127.0.0.1:${port}`])]
  : [origin];
const io = new SocketServer(server, {
  cors: { origin: allowedOrigins, methods: ["GET", "POST"], credentials: true },
  transports: ["websocket", "polling"],
  pingInterval: 25000,
  pingTimeout: 20000,
  maxHttpBufferSize: 1e5,
});
globalThis.__numberoutIo = io;

if (process.env.REDIS_URL) {
  const pubClient = createClient({ url: process.env.REDIS_URL });
  const subClient = pubClient.duplicate();
  await Promise.all([pubClient.connect(), subClient.connect()]);
  io.adapter(createAdapter(pubClient, subClient));
} else if (!dev) {
  throw new Error("REDIS_URL is required in production for rate limits and multiplayer scaling");
}

io.use(async (socket, nextSocket) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token || !process.env.CLERK_SECRET_KEY) throw new Error("Sign in to connect");
    const claims = await verifyToken(token, { secretKey: process.env.CLERK_SECRET_KEY, authorizedParties: allowedOrigins });
    if (!claims.sub) throw new Error("Invalid session");
    socket.data.userId = claims.sub;
    nextSocket();
  } catch {
    nextSocket(new Error("Authentication required"));
  }
});

io.on("connection", (socket) => {
  void socket.join(`user:${socket.data.userId}`);
  socket.on("room:subscribe", async (payload, ack = () => {}) => {
    try {
      const rate = await rateLimit(`socket:${socket.data.userId}:subscribe`, 30, 60);
      if (!rate.allowed) return ack({ ok: false, error: "Please wait before reconnecting" });
      const roomId = String(payload?.roomId || "").toUpperCase();
      if (!/^[A-Z0-9]{6,12}$/.test(roomId)) return ack({ ok: false, error: "Invalid room" });
      const [room, player] = await Promise.all([
        Room.findOne({ roomId, roomStatus: "ACTIVE" }).select("adminId"),
        Player.findOne({ roomId, userId: socket.data.userId, playerStatus: "ACTIVE" }).select("_id"),
      ]);
      if (!room || (room.adminId !== socket.data.userId && !player)) return ack({ ok: false, error: "Room access denied" });
      await socket.join(`room:${roomId}`);
      socket.data.roomId = roomId;
      await broadcastPresence(roomId);
      ack({ ok: true });
    } catch {
      ack({ ok: false, error: "Could not connect to room" });
    }
  });
  socket.on("room:unsubscribe", async (payload, ack = () => {}) => {
    const roomId = String(payload?.roomId || "").toUpperCase();
    if (!/^[A-Z0-9]{6,12}$/.test(roomId) || socket.data.roomId !== roomId) return ack({ ok: true });
    await socket.leave(`room:${roomId}`);
    socket.data.roomId = null;
    await broadcastPresence(roomId);
    ack({ ok: true });
  });
  socket.on("disconnect", () => {
    if (socket.data.roomId) void broadcastPresence(socket.data.roomId);
  });
});

async function broadcastPresence(roomId) {
  try {
    const sockets = await io.in(`room:${roomId}`).fetchSockets();
    const connectedUserIds = [...new Set(sockets.map((item) => item.data.userId))];
    io.to(`room:${roomId}`).emit("room:presence", { connectedUserIds, count: connectedUserIds.length });
  } catch (error) {
    console.error("Presence broadcast failed:", error.message);
  }
}

server.listen(port, hostname, () => console.log(`NUMBEROUT ready at ${origin}`));
