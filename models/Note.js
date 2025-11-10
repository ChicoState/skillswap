import mongoose from "mongoose";

const noteSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 100 },
  author: { type: String, required: true, trim: true, maxlength: 100 },
  desiredSkill: { type: String, required: true, trim: true, maxlength: 200 },
  offeredSkill: { type: String, required: true, trim: true, maxlength: 200 },
  description: { type: String, required: true, trim: true, maxlength: 500 },
  contact: { type: String, required: true, trim: true, maxlength: 200 },
  ownerId: { type: String, index: true },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model("Note", noteSchema);
