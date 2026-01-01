import { Schema, model, models, Types } from "mongoose";

const CharacterSchema = new Schema({
  drawingId: { type: Types.ObjectId, ref: "Drawing", index: true, required: true },
  name: String,
  type: String,
  createdAt: { type: Date, default: Date.now },
});

export default models.Character || model("Character", CharacterSchema);

