import { Schema, model, models, Types } from "mongoose";

const ChildNoteSchema = new Schema({
  childId: { type: Types.ObjectId, ref: "Child", index: true, required: true },
  classroomId: { type: Types.ObjectId, ref: "Classroom", index: true, required: true },
  teacherId: { type: Types.ObjectId, ref: "User", index: true, required: true },
  note: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

ChildNoteSchema.index({ childId: 1, classroomId: 1 }, { unique: true });

export default models.ChildNote || model("ChildNote", ChildNoteSchema);

