import { Schema, model, models } from "mongoose";

const UserSchema = new Schema({
  role: { type: String, enum: ["teacher", "guardian"], required: true },
  email: { type: String, required: true, unique: true, index: true },
  passwordHash: { type: String, required: true },
  displayName: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

export default models.User || model("User", UserSchema);

