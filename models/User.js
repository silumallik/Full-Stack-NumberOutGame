import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
  clerkId: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true, maxlength: 80 },
  email: { type: String, default: "", maxlength: 320 },
  imageUrl: { type: String, default: "", maxlength: 2048 },
  createdAt: { type: Date, default: Date.now, immutable: true },
  expiresAt: { type: Date, required: true },
}, { versionKey: false });

UserSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export default mongoose.models.User || mongoose.model("User", UserSchema);
