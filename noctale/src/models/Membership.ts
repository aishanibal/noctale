import { Schema, model, models, Types } from "mongoose";

const MembershipSchema = new Schema({
  classroomId: { type: Types.ObjectId, ref: "Classroom", index: true, required: true },
  childId: { type: Types.ObjectId, ref: "Child", index: true, required: true },
  createdAt: { type: Date, default: Date.now },
});

MembershipSchema.index({ classroomId: 1, childId: 1 }, { unique: true });

export default models.Membership || model("Membership", MembershipSchema);

