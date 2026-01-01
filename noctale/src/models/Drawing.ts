import { Schema, model, models, Types } from "mongoose";

const DrawingSchema = new Schema({
  childId: { type: Types.ObjectId, ref: "Child", index: true, required: true },
  classroomId: { type: Types.ObjectId, ref: "Classroom" }, // optional
  bucket: String,
  key: String,
  fileUrl: { type: String, required: true },
  contentType: String,
  referenceImageUrl: String, // URL of the refined reference image
  referenceImageKey: String, // GCS key for the reference image
  createdAt: { type: Date, default: Date.now },
});

DrawingSchema.index({ childId: 1, createdAt: -1 });

export default models.Drawing || model("Drawing", DrawingSchema);

