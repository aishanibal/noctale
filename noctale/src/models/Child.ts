import { Schema, model, models, Types } from "mongoose";

const ChildSchema = new Schema({
  userId: { type: Types.ObjectId, ref: "User", index: true, required: true },
  firstName: { type: String, required: true },
  grade: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

export default models.Child || model("Child", ChildSchema);

