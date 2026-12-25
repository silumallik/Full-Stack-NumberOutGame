import mongoose from "mongoose";

const PlayerSchema = new mongoose.Schema({
  roomId: { type: String, required: true, index: true },
  userId: { type: String, required: true },
  playerName: { type: String, required: true, maxlength: 32 },
  avatarUrl: { type: String, default: "", maxlength: 2048 },
  betAmount: { type: Number, required: true, min: 1, max: 1000000 },
  selectedNumbers: { type: [Number], default: [] },
  selectionLocked: { type: Boolean, default: false },
  playerStatus: { type: String, enum: ["ACTIVE", "LEFT"], default: "ACTIVE" },
  nextRoundInvitedRound: { type: Number, default: null },
  joinedAt: { type: Date, default: Date.now },
}, { timestamps: true });

PlayerSchema.index({ roomId: 1, userId: 1 }, { unique: true });
PlayerSchema.index({ roomId: 1, playerStatus: 1, joinedAt: 1 });
export default mongoose.models.Player || mongoose.model("Player", PlayerSchema);
