import mongoose from "mongoose";

const noteSchema = new mongoose.Schema({
  title: { type: String, trim: true, maxlength: 100 },
  author: { type: String, trim: true, maxlength: 100 },
  skill: { type: String, trim: true, maxlength: 200 },
  description: { type: String, trim: true, maxlength: 500 },
  contact: { type: String, trim: true, maxlength: 200 },
}, { timestamps: true });

export default mongoose.model("Note", noteSchema);
