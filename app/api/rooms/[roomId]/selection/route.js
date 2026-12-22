import mongoose from "mongoose";
import { api, emitRoom, json } from "@/lib/http";
import { parseJson, selectionSchema, roomIdSchema } from "@/lib/schemas";
import { connectDB } from "@/lib/db";
import { getRoomOrThrow } from "@/lib/room-helpers";
import Player from "@/models/Player";
import GameRound from "@/models/GameRound";

export const runtime = "nodejs";

export const PATCH = api(async (request, context, userId) => {
  const { roomId: rawId } = await context.params;
  const roomId = roomIdSchema.parse(rawId.toUpperCase());
  const { selectedNumbers } = await parseJson(request, selectionSchema);
  await connectDB();
  const room = await getRoomOrThrow(roomId);
  const player = await Player.findOne({ roomId, userId, playerStatus: "ACTIVE" });
  if (!player) return json({ error: "You need admin approval to join this room" }, 403);
  if (room.adminId === userId) return json({ error: "Admins do not have player selections" }, 403);
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const round = await GameRound.findOneAndUpdate(
        { _id: room.currentRound, gameStatus: "OPEN", selectionsLocked: false },
        { $inc: { selectionVersion: 1 } },
        { new: true, session },
      );
      if (!round) { const error = new Error("Selections are locked for this round"); error.status = 409; throw error; }
      const updated = await Player.findOneAndUpdate(
        { _id: player._id, roomId, userId, playerStatus: "ACTIVE", selectionLocked: false },
        { $set: { selectedNumbers } }, { new: true, runValidators: true, session },
      );
      if (!updated) { const error = new Error("Your selection is locked"); error.status = 409; throw error; }
    });
  } finally { await session.endSession(); }
  emitRoom(roomId, "player:selection-updated", { playerId: String(player._id), selectedNumbers });
  return json({ selectedNumbers });
}, { limit: 25, windowSeconds: 60 });
