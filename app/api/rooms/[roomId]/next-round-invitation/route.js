import { api, json } from "@/lib/http";
import { parseJson, nextRoundInviteDecisionSchema, roomIdSchema } from "@/lib/schemas";
import { connectDB } from "@/lib/db";
import { getRoomOrThrow } from "@/lib/room-helpers";
import Player from "@/models/Player";
import GameRound from "@/models/GameRound";

export const runtime = "nodejs";

export const POST = api(async (request, context, userId) => {
  const { roomId: rawId } = await context.params;
  const roomId = roomIdSchema.parse(rawId.toUpperCase());
  const { decision } = await parseJson(request, nextRoundInviteDecisionSchema);
  await connectDB();
  const room = await getRoomOrThrow(roomId);
  if (room.adminId === userId) return json({ error: "Room admins do not need a player invitation" }, 400);
  const round = await GameRound.findById(room.currentRound).select("roundNumber gameStatus").lean();
  if (!round || round.gameStatus !== "OPEN") return json({ error: "This invitation is no longer available" }, 409);
  const player = await Player.findOneAndUpdate(
    { roomId, userId, playerStatus: "LEFT", nextRoundInvitedRound: round.roundNumber },
    { $set: { nextRoundInvitedRound: null } },
    { new: true },
  );
  if (!player) return json({ error: "This invitation has already been answered" }, 409);
  return json({ decision, playerName: player.playerName });
}, { limit: 12, windowSeconds: 60 });
