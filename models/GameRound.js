import mongoose from "mongoose";

const GameRoundSchema = new mongoose.Schema({
  roomId: { type: String, required: true, index: true },
  roundNumber: { type: Number, required: true, min: 1 },
  generatedNumber: { type: Number, min: 0, max: 9, default: null },
  gameStatus: { type: String, enum: ["OPEN", "LOCKED", "COMPLETED"], default: "OPEN" },
  selectionsLocked: { type: Boolean, default: false },
  selectionVersion: { type: Number, default: 0 },
  startedAt: { type: Date, default: Date.now },
  generatedAt: Date,
  completedAt: Date,
}, { timestamps: true });

GameRoundSchema.index({ roomId: 1, roundNumber: 1 }, { unique: true });
GameRoundSchema.index({ roomId: 1, gameStatus: 1 });
export default mongoose.models.GameRound || mongoose.model("GameRound", GameRoundSchema);
