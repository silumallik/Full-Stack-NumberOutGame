import mongoose from "mongoose";

const JoinRequestSchema = new mongoose.Schema({
  roomId: { type: String, required: true, index: true },
  userId: { type: String, required: true },
  playerName: { type: String, required: true, maxlength: 32 },
  avatarUrl: { type: String, default: "", maxlength: 2048 },
  betAmount: { type: Number, required: true, min: 1, max: 1000000 },
  selectedNumbers: { type: [Number], required: true, validate: [(v) => v.length === 3, "Choose three numbers"] },
  requestStatus: { type: String, enum: ["PENDING", "APPROVED", "REJECTED"], default: "PENDING" },
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true, default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) },
  decidedAt: Date,
}, { versionKey: false });

JoinRequestSchema.index({ roomId: 1, createdAt: -1 });
JoinRequestSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
JoinRequestSchema.index({ roomId: 1, userId: 1 }, { unique: true, partialFilterExpression: { requestStatus: "PENDING" } });
export default mongoose.models.JoinRequest || mongoose.model("JoinRequest", JoinRequestSchema);
