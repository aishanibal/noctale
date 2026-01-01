import { Schema, model, models, Types } from "mongoose";

const PageSchema = new Schema(
  {
    page: Number,
    title: String,
    text: String,
    imageUrl: String, // each page has text + image
  },
  { _id: false }
);

const StorySchema = new Schema({
  childId: { type: Types.ObjectId, ref: "Child", index: true, required: true },
  drawingId: { type: Types.ObjectId, ref: "Drawing", required: true },
  classroomId: { type: Types.ObjectId, ref: "Classroom" }, // optional
  moralTags: [String],
  tone: String,
  pages: { type: [PageSchema], default: [] },
  reportUrl: { type: String }, // optional GCS link to report
  createdAt: { type: Date, default: Date.now },
});

StorySchema.index({ childId: 1, createdAt: -1 });

export default models.Story || model("Story", StorySchema);

