import { randomBytes, timingSafeEqual } from "node:crypto";
import mongoose from "mongoose";
import { api, json } from "@/lib/http";
import { parseJson, roomCreateSchema } from "@/lib/schemas";
import { connectDB } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import Room from "@/models/Room";
import Player from "@/models/Player";
import JoinRequest from "@/models/JoinRequest";
import GameRound from "@/models/GameRound";

export const runtime = "nodejs";

export const GET = api(async (_request, _context, userId) => {
  await connectDB();
  const rooms = await Room.find({ roomStatus: "ACTIVE" }).sort({ createdAt: -1 }).limit(100).lean();
  const roomIds = rooms.map((room) => room.roomId);
  const [players, rounds, pending] = await Promise.all([
    Player.find({ roomId: { $in: roomIds }, playerStatus: "ACTIVE" }).select("roomId userId").lean(),
    GameRound.find({ _id: { $in: rooms.map((room) => room.currentRound) } }).lean(),
    JoinRequest.find({ roomId: { $in: roomIds }, userId, requestStatus: "PENDING" }).select("roomId").lean(),
  ]);
  const roundMap = new Map(rounds.map((round) => [String(round._id), round]));
  const pendingIds = new Set(pending.map((request) => request.roomId));
  return json({ rooms: rooms.map((room) => ({
    roomId: room.roomId,
    adminName: room.adminName,
    currentRound: roundMap.get(String(room.currentRound))?.roundNumber || 1,
    gameStatus: roundMap.get(String(room.currentRound))?.gameStatus || "OPEN",
    playerCount: players.filter((player) => player.roomId === room.roomId).length,
    isAdmin: room.adminId === userId,
    isMember: players.some((player) => player.roomId === room.roomId && player.userId === userId),
    requestPending: pendingIds.has(room.roomId),
  })) });
});

export const POST = api(async (request, _context, userId, user) => {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const ipRate = await rateLimit(`room-create-ip:${ip}`, 8, 3600);
  if (!ipRate.allowed) return json({ error: "Too many rooms have been created from this network. Try again later." }, 429);
  const { password } = await parseJson(request, roomCreateSchema);
  const expected = process.env.ROOM_CREATION_PASSWORD;
  if (!expected) return json({ error: "ROOM_CREATION_PASSWORD is not configured on the server" }, 503);
  const providedBytes = Buffer.from(password);
  const expectedBytes = Buffer.from(expected);
  if (providedBytes.length !== expectedBytes.length || !timingSafeEqual(providedBytes, expectedBytes)) {
    return json({ error: "That room code is not correct" }, 403);
  }
  await connectDB();
  const session = await mongoose.startSession();
  let created;
  try {
    await session.withTransaction(async () => {
      let roomId;
      for (let attempt = 0; attempt < 5; attempt += 1) {
        roomId = randomBytes(4).toString("hex").toUpperCase();
        if (!await Room.exists({ roomId }).session(session)) break;
      }
      const [round] = await GameRound.create([{ roomId, roundNumber: 1 }], { session });
      const [room] = await Room.create([{ roomId, adminId: userId, adminName: user.name, currentRound: round._id }], { session });
      created = { roomId: room.roomId, currentRound: 1 };
    });
  } finally { await session.endSession(); }
  return json({ room: created }, 201);
}, { limit: 5, windowSeconds: 3600 });
