import { api, emitRoom, emitUser, json } from "@/lib/http";
import { parseJson, actionSchema, roomIdSchema } from "@/lib/schemas";
import { connectDB } from "@/lib/db";
import { getRoomOrThrow, requireAdmin } from "@/lib/room-helpers";
import GameRound from "@/models/GameRound";
import { deleteRoomData, generateRoundResults, lockRound, startNextRound } from "@/services/room-actions";

export const runtime = "nodejs";

export const POST = api(async (request, context, userId) => {
  const { roomId: rawId } = await context.params;
  const roomId = roomIdSchema.parse(rawId.toUpperCase());
  const { action, roundNumber: expectedRoundNumber } = await parseJson(request, actionSchema);
  await connectDB();
  const room = await getRoomOrThrow(roomId);
  requireAdmin(room, userId);

  if (action !== "delete") {
    const currentRound = await GameRound.findById(room.currentRound).select("roundNumber").lean();
    if (!currentRound || currentRound.roundNumber !== expectedRoundNumber) {
      return json({ error: "The room has moved to a new round. Refresh and try again." }, 409);
    }
  }

  if (action === "delete") {
    await deleteRoomData(roomId, userId);
    emitRoom(roomId, "room:deleted", { roomId, message: "This room has been closed by its admin." });
    globalThis.__numberoutIo?.in(`room:${roomId}`).disconnectSockets(true);
    return json({ deleted: true });
  }

  if (action === "lock") {
    const { roundNumber, waitingUsers } = await lockRound(roomId, room.currentRound, expectedRoundNumber);
    for (const pendingUserId of waitingUsers) emitUser(pendingUserId, "room:join-rejected", { userId: pendingUserId, roomId, reason: "ROUND_LOCKED" });
    emitRoom(roomId, "game:selections-locked", { roundNumber });
    emitRoom(roomId, "room:players-updated", { roomId });
    return json({ gameStatus: "LOCKED", roundNumber });
  }

  if (action === "generate") {
    const result = await generateRoundResults(roomId, room.currentRound, expectedRoundNumber);
    emitRoom(roomId, "game:number-generated", { generatedNumber: result.generatedNumber, roundNumber: result.roundNumber });
    emitRoom(roomId, "game:results-updated", { roundNumber: result.roundNumber, results: result.results });
    return json(result);
  }

  const { roundNumber, closedRequesters, invitedUsers } = await startNextRound(roomId, userId, expectedRoundNumber);
  for (const pendingUserId of closedRequesters) emitUser(pendingUserId, "room:join-rejected", { userId: pendingUserId, roomId, reason: "ROUND_RESET" });
  for (const invitedUser of invitedUsers) emitUser(invitedUser.userId, "room:next-round-invitation", { roomId, roundNumber, playerName: invitedUser.playerName });
  emitRoom(roomId, "game:reset-completed", { roundNumber });
  emitRoom(roomId, "room:players-updated", { roomId });
  return json({ gameStatus: "OPEN", roundNumber, invitedCount: invitedUsers.length });
}, { limit: 10, windowSeconds: 60 });
