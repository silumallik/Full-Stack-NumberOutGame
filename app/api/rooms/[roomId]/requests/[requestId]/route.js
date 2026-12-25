import mongoose from "mongoose";
import { api, emitRoom, emitUser, json } from "@/lib/http";
import { parseJson, requestDecisionSchema, roomIdSchema } from "@/lib/schemas";
import { connectDB } from "@/lib/db";
import { getRoomOrThrow, requireAdmin } from "@/lib/room-helpers";
import Player from "@/models/Player";
import JoinRequest from "@/models/JoinRequest";
import GameRound from "@/models/GameRound";
import Room from "@/models/Room";

export const runtime = "nodejs";

export const PATCH = api(async (request, context, userId) => {
  const { roomId: rawId, requestId } = await context.params;
  const roomId = roomIdSchema.parse(rawId.toUpperCase());
  if (!mongoose.isValidObjectId(requestId)) return json({ error: "Invalid request" }, 400);
  const { decision } = await parseJson(request, requestDecisionSchema);
  await connectDB();
  const room = await getRoomOrThrow(roomId);
  requireAdmin(room, userId);
  const session = await mongoose.startSession();
  let approvedPlayer;
  let decidedUser;
  try {
    await session.withTransaction(async () => {
      const joinRequest = await JoinRequest.findOne({ _id: requestId, roomId, requestStatus: "PENDING" }).session(session);
      if (!joinRequest) { const error = new Error("This request has already been handled"); error.status = 409; throw error; }
      decidedUser = joinRequest.userId;
      if (decision === "approve") {
        const latestRoom = await Room.findOne({ roomId, adminId: userId, roomStatus: "ACTIVE" }).session(session);
        if (!latestRoom) { const error = new Error("Room not found"); error.status = 404; throw error; }
        const round = await GameRound.findOneAndUpdate(
          { _id: latestRoom.currentRound, gameStatus: "OPEN", selectionsLocked: false },
          { $inc: { selectionVersion: 1 } }, { new: true, session },
        );
        if (!round) { const error = new Error("The round is locked. Start a new round before approving players."); error.status = 409; throw error; }
        approvedPlayer = await Player.findOne({ roomId, userId: joinRequest.userId }).session(session);
        if (approvedPlayer) {
          approvedPlayer.playerName = joinRequest.playerName;
          approvedPlayer.avatarUrl = joinRequest.avatarUrl;
          approvedPlayer.betAmount = joinRequest.betAmount;
          approvedPlayer.selectedNumbers = joinRequest.selectedNumbers;
          approvedPlayer.selectionLocked = false;
          approvedPlayer.playerStatus = "ACTIVE";
          approvedPlayer.nextRoundInvitedRound = null;
          approvedPlayer.joinedAt = new Date();
          await approvedPlayer.save({ session });
        } else {
          [approvedPlayer] = await Player.create([{
            roomId, userId: joinRequest.userId, playerName: joinRequest.playerName,
            avatarUrl: joinRequest.avatarUrl, betAmount: joinRequest.betAmount, selectedNumbers: joinRequest.selectedNumbers,
          }], { session });
        }
      }
      joinRequest.requestStatus = decision === "approve" ? "APPROVED" : "REJECTED";
      joinRequest.decidedAt = new Date();
      await joinRequest.save({ session });
    });
  } finally { await session.endSession(); }
  if (decision === "approve") {
    emitUser(decidedUser, "room:join-approved", { userId: decidedUser, roomId });
    emitRoom(roomId, "room:player-joined", { player: { id: String(approvedPlayer._id), userId: approvedPlayer.userId, playerName: approvedPlayer.playerName, avatarUrl: approvedPlayer.avatarUrl, betAmount: approvedPlayer.betAmount, selectedNumbers: approvedPlayer.selectedNumbers, selectionLocked: false } });
  } else {
    emitUser(decidedUser, "room:join-rejected", { userId: decidedUser, roomId });
  }
  emitRoom(roomId, "room:players-updated", { roomId });
  return json({ status: decision === "approve" ? "APPROVED" : "REJECTED" });
}, { limit: 30, windowSeconds: 60 });
