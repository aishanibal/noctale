import { Schema, model, models, Types } from "mongoose";

const ClassroomSchema = new Schema({
  teacherId: { type: Types.ObjectId, ref: "User", index: true, required: true },
  name: String,
  gradeBand: String,
  inviteCode: String,
  pdfUrl: { type: String }, // optional GCS link to classroom PDF
  createdAt: { type: Date, default: Date.now },
});

export default models.Classroom || model("Classroom", ClassroomSchema);

