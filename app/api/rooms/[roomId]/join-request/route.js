import { api, emitRoom, json } from "@/lib/http";
import mongoose from "mongoose";
import { parseJson, joinSchema, roomIdSchema } from "@/lib/schemas";
import { connectDB } from "@/lib/db";
import { getRoomOrThrow } from "@/lib/room-helpers";
import Room from "@/models/Room";
import Player from "@/models/Player";
import JoinRequest from "@/models/JoinRequest";
import GameRound from "@/models/GameRound";
import User from "@/models/User";

export const runtime = "nodejs";

export const POST = api(async (request, context, userId) => {
  const { roomId: rawId } = await context.params;
  const roomId = roomIdSchema.parse(rawId.toUpperCase());
  const input = await parseJson(request, joinSchema);
  await connectDB();
  const room = await getRoomOrThrow(roomId);
  if (room.adminId === userId) return json({ error: "Room admins do not need to request entry" }, 400);
  const user = await User.findOne({ clerkId: userId }).select("imageUrl").lean();
  const session = await mongoose.startSession();
  let requestDoc;
  try {
    await session.withTransaction(async () => {
      const latestRoom = await Room.findOne({ roomId, roomStatus: "ACTIVE" }).session(session);
      if (!latestRoom) { const error = new Error("Room not found or closed"); error.status = 404; throw error; }
      if (latestRoom.adminId === userId) { const error = new Error("Room admins do not need to request entry"); error.status = 400; throw error; }
      if (await Player.exists({ roomId, userId, playerStatus: "ACTIVE" }).session(session)) {
        const error = new Error("You are already in this room"); error.status = 409; throw error;
      }
      const round = await GameRound.findOneAndUpdate(
        { _id: latestRoom.currentRound, gameStatus: "OPEN", selectionsLocked: false },
        { $inc: { selectionVersion: 1 } }, { new: true, session },
      );
      if (!round) { const error = new Error("This round is locked. Try again after the next round starts."); error.status = 409; throw error; }
      requestDoc = await JoinRequest.findOneAndUpdate(
        { roomId, userId, requestStatus: "PENDING" },
        { $set: { ...input, avatarUrl: user?.imageUrl || "", expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) } },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true, session },
      );
      await Player.updateOne({ roomId, userId }, { $set: { nextRoundInvitedRound: null } }, { session });
    });
  } finally { await session.endSession(); }
  emitRoom(roomId, "room:join-request-received", { id: String(requestDoc._id), playerName: requestDoc.playerName, avatarUrl: requestDoc.avatarUrl, betAmount: requestDoc.betAmount, selectedNumbers: requestDoc.selectedNumbers, createdAt: requestDoc.createdAt });
  return json({ request: { status: requestDoc.requestStatus, createdAt: requestDoc.createdAt } }, 201);
}, { limit: 8, windowSeconds: 300 });
