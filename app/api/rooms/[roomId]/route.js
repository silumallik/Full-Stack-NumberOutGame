import { api, json } from "@/lib/http";
import { connectDB } from "@/lib/db";
import { roomIdSchema } from "@/lib/schemas";
import Room from "@/models/Room";
import Player from "@/models/Player";
import JoinRequest from "@/models/JoinRequest";
import GameRound from "@/models/GameRound";
import GameResult from "@/models/GameResult";

export const runtime = "nodejs";

export const GET = api(async (_request, context, userId) => {
  const { roomId: rawId } = await context.params;
  const roomId = roomIdSchema.parse(rawId.toUpperCase());
  await connectDB();
  const room = await Room.findOne({ roomId, roomStatus: "ACTIVE" }).lean();
  if (!room) return json({ error: "This room is no longer available" }, 404);
  const round = await GameRound.findById(room.currentRound).lean();
  const [players, ownMembership, ownRequest, previousPlayer] = await Promise.all([
    Player.find({ roomId, playerStatus: "ACTIVE" }).sort({ joinedAt: 1 }).lean(),
    Player.findOne({ roomId, userId, playerStatus: "ACTIVE" }).select("_id").lean(),
    JoinRequest.findOne({ roomId, userId }).sort({ createdAt: -1 }).lean(),
    Player.findOne({ roomId, userId }).select("playerName playerStatus nextRoundInvitedRound").lean(),
  ]);
  const isAdmin = room.adminId === userId;
  const members = players.map((player) => ({
    id: String(player._id),
    userId: player.userId,
    playerName: player.playerName,
    avatarUrl: player.avatarUrl,
    betAmount: player.betAmount,
    selectedNumbers: player.selectedNumbers,
    selectionLocked: player.selectionLocked,
    playerStatus: player.playerStatus,
    isOnline: false,
  }));
  const [requests, results] = await Promise.all([
    isAdmin ? JoinRequest.find({ roomId, requestStatus: "PENDING" }).sort({ createdAt: 1 }).lean() : [],
    (isAdmin || ownMembership) && round?.gameStatus === "COMPLETED" ? GameResult.find({ roundId: round._id }).sort({ createdAt: 1 }).lean() : [],
  ]);
  const mayEnterRoom = isAdmin || Boolean(ownMembership);
  return json({
    room: { roomId, adminId: room.adminId, adminName: room.adminName, currentRound: round?.roundNumber || 1, playerCount: players.length, isAdmin, isMember: Boolean(ownMembership) },
    round: round ? { id: String(round._id), roundNumber: round.roundNumber, gameStatus: round.gameStatus, selectionsLocked: round.selectionsLocked, generatedNumber: round.generatedNumber, generatedAt: round.generatedAt } : null,
    players: mayEnterRoom ? members : [],
    requests: requests.map((item) => ({ id: String(item._id), playerName: item.playerName, avatarUrl: item.avatarUrl, playerId: item.userId, betAmount: item.betAmount, selectedNumbers: item.selectedNumbers, createdAt: item.createdAt })),
    ownRequest: ownRequest ? { status: ownRequest.requestStatus, createdAt: ownRequest.createdAt } : null,
    previousPlayer: previousPlayer ? { playerName: previousPlayer.playerName } : null,
    nextRoundInvitation: previousPlayer?.playerStatus === "LEFT" && previousPlayer.nextRoundInvitedRound === round?.roundNumber
      ? { roundNumber: round.roundNumber, playerName: previousPlayer.playerName }
      : null,
    results: results.map((item) => ({ playerId: String(item.playerId), playerName: item.playerName, avatarUrl: item.avatarUrl, betAmount: item.betAmount, selectedNumbers: item.selectedNumbers, generatedNumber: item.generatedNumber, matchedPosition: item.matchedPosition, payoutMultiplier: item.payoutMultiplier, payoutAmount: item.payoutAmount, netProfit: item.netProfit, resultStatus: item.resultStatus })),
  });
});
