import mongoose from "mongoose";

const RoomSchema = new mongoose.Schema({
  roomId: { type: String, required: true, unique: true, uppercase: true, index: true },
  adminId: { type: String, required: true, index: true },
  adminName: { type: String, required: true, maxlength: 80 },
  roomStatus: { type: String, enum: ["ACTIVE", "CLOSED"], default: "ACTIVE", index: true },
  currentRound: { type: mongoose.Schema.Types.ObjectId, ref: "GameRound", required: true },
}, { timestamps: true });

RoomSchema.index({ adminId: 1, roomStatus: 1 });
export default mongoose.models.Room || mongoose.model("Room", RoomSchema);
