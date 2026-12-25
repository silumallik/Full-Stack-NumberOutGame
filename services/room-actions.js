import { randomInt } from "node:crypto";
import mongoose from "mongoose";
import { calculatePayout } from "@/services/game";
import Room from "@/models/Room";
import Player from "@/models/Player";
import JoinRequest from "@/models/JoinRequest";
import GameRound from "@/models/GameRound";
import GameResult from "@/models/GameResult";

export async function deleteRoomData(roomId, adminId) {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const room = await Room.findOne({ roomId, adminId, roomStatus: "ACTIVE" }).session(session);
      if (!room) { const error = new Error("Room not found"); error.status = 404; throw error; }
      await Player.deleteMany({ roomId }, { session });
      await JoinRequest.deleteMany({ roomId }, { session });
      await GameResult.deleteMany({ roomId }, { session });
      await GameRound.deleteMany({ roomId }, { session });
      await Room.deleteOne({ _id: room._id }, { session });
    });
  } finally { await session.endSession(); }
}

export async function lockRound(roomId, roundId, expectedRoundNumber) {
  const session = await mongoose.startSession();
  let roundNumber;
  let waitingUsers = [];
  try {
    await session.withTransaction(async () => {
      const pendingRequests = await JoinRequest.find({ roomId, requestStatus: "PENDING" }).select("userId").session(session);
      waitingUsers = pendingRequests.map((item) => item.userId);
      const players = await Player.find({ roomId, playerStatus: "ACTIVE" }).session(session);
      if (!players.length) { const error = new Error("At least one approved player is needed"); error.status = 409; throw error; }
      if (players.some((player) => player.selectedNumbers.length !== 3 || new Set(player.selectedNumbers).size !== 3)) {
        const error = new Error("Every player needs three numbers before selections can lock"); error.status = 409; throw error;
      }
      const round = await GameRound.findOneAndUpdate(
        { _id: roundId, roundNumber: expectedRoundNumber, gameStatus: "OPEN", selectionsLocked: false },
        { $set: { gameStatus: "LOCKED", selectionsLocked: true } },
        { new: true, session },
      );
      if (!round) { const error = new Error("Selections are already locked or the round changed"); error.status = 409; throw error; }
      await Player.updateMany({ roomId, playerStatus: "ACTIVE" }, { $set: { selectionLocked: true } }, { session });
      await JoinRequest.updateMany({ roomId, requestStatus: "PENDING" }, { $set: { requestStatus: "REJECTED", decidedAt: new Date() } }, { session });
      roundNumber = round.roundNumber;
    });
  } finally { await session.endSession(); }
  return { roundNumber, waitingUsers };
}

export async function generateRoundResults(roomId, roundId, expectedRoundNumber) {
  const generatedNumber = randomInt(0, 10);
  const session = await mongoose.startSession();
  let resultPayload;
  try {
    await session.withTransaction(async () => {
      const round = await GameRound.findOne({ _id: roundId, roomId, roundNumber: expectedRoundNumber, gameStatus: "LOCKED", selectionsLocked: true, generatedNumber: null }).session(session);
      if (!round) { const error = new Error("Lock selections before generating the number"); error.status = 409; throw error; }
      const players = await Player.find({ roomId, playerStatus: "ACTIVE", selectionLocked: true }).session(session);
      if (!players.length || players.some((player) => player.selectedNumbers.length !== 3)) {
        const error = new Error("There are no valid locked selections"); error.status = 409; throw error;
      }
      const results = players.map((player) => ({
        roomId, roundId: round._id, playerId: player._id, playerName: player.playerName,
        avatarUrl: player.avatarUrl, betAmount: player.betAmount, selectedNumbers: player.selectedNumbers,
        generatedNumber, ...calculatePayout(player.betAmount, player.selectedNumbers, generatedNumber),
      }));
      await GameResult.insertMany(results, { session, ordered: true });
      const now = new Date();
      await GameRound.updateOne({ _id: round._id, gameStatus: "LOCKED", generatedNumber: null }, {
        $set: { generatedNumber, gameStatus: "COMPLETED", generatedAt: now, completedAt: now },
      }, { session });
      resultPayload = {
        generatedNumber,
        roundNumber: round.roundNumber,
        results: results.map((item) => ({
          playerId: String(item.playerId), playerName: item.playerName, avatarUrl: item.avatarUrl,
          betAmount: item.betAmount, selectedNumbers: item.selectedNumbers, generatedNumber,
          matchedPosition: item.matchedPosition, payoutMultiplier: item.payoutMultiplier,
          payoutAmount: item.payoutAmount, netProfit: item.netProfit, resultStatus: item.resultStatus,
        })),
      };
    });
  } finally { await session.endSession(); }
  return resultPayload;
}

export async function startNextRound(roomId, adminId, expectedRoundNumber) {
  const session = await mongoose.startSession();
  let nextRound;
  let closedRequesters = [];
  let invitedUsers = [];
  try {
    await session.withTransaction(async () => {
      const room = await Room.findOne({ roomId, adminId, roomStatus: "ACTIVE" }).session(session);
      if (!room) { const error = new Error("Room not found"); error.status = 404; throw error; }
      const oldRound = await GameRound.findById(room.currentRound).session(session);
      if (!oldRound) { const error = new Error("Current round not found"); error.status = 409; throw error; }
      if (oldRound.roundNumber !== expectedRoundNumber) { const error = new Error("The room has moved to a new round. Refresh and try again."); error.status = 409; throw error; }
      const pendingRequests = await JoinRequest.find({ roomId, requestStatus: "PENDING" }).select("userId").session(session);
      closedRequesters = pendingRequests.map((item) => item.userId);
      const activePlayers = await Player.find({ roomId, playerStatus: "ACTIVE" }).select("userId playerName").session(session);
      invitedUsers = activePlayers.map((player) => ({ userId: player.userId, playerName: player.playerName }));
      [nextRound] = await GameRound.create([{ roomId, roundNumber: oldRound.roundNumber + 1 }], { session });
      await GameResult.deleteMany({ roundId: oldRound._id }, { session });
      await Player.updateMany({ roomId, playerStatus: "ACTIVE" }, { $set: { playerStatus: "LEFT", selectedNumbers: [], selectionLocked: false, nextRoundInvitedRound: nextRound.roundNumber } }, { session });
      await JoinRequest.updateMany({ roomId, requestStatus: "PENDING" }, { $set: { requestStatus: "REJECTED", decidedAt: new Date() } }, { session });
      await Room.updateOne({ _id: room._id, currentRound: oldRound._id }, { $set: { currentRound: nextRound._id } }, { session });
      await GameRound.deleteOne({ _id: oldRound._id }, { session });
    });
  } finally { await session.endSession(); }
  return { roundNumber: nextRound.roundNumber, closedRequesters, invitedUsers };
}
