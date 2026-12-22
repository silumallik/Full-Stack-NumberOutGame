import mongoose from "mongoose";

const GameResultSchema = new mongoose.Schema({
  roomId: { type: String, required: true, index: true },
  roundId: { type: mongoose.Schema.Types.ObjectId, ref: "GameRound", required: true },
  playerId: { type: mongoose.Schema.Types.ObjectId, ref: "Player", required: true },
  playerName: { type: String, required: true },
  avatarUrl: { type: String, default: "", maxlength: 2048 },
  betAmount: { type: Number, required: true },
  selectedNumbers: { type: [Number], required: true },
  generatedNumber: { type: Number, required: true, min: 0, max: 9 },
  matchedPosition: { type: Number, min: 1, max: 3, default: null },
  payoutMultiplier: { type: Number, required: true, min: 0, max: 4 },
  payoutAmount: { type: Number, required: true, min: 0 },
  netProfit: { type: Number, required: true },
  resultStatus: { type: String, enum: ["WIN", "BREAK_EVEN", "LOSS"], required: true },
}, { timestamps: true });

GameResultSchema.index({ roundId: 1, playerId: 1 }, { unique: true });
GameResultSchema.index({ roomId: 1, roundId: 1 });
export default mongoose.models.GameResult || mongoose.model("GameResult", GameResultSchema);
