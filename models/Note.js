/* FILE HEADER
 * AUTHOR: Harsh Sharma | CREATED: 11/11/2025
 * UPDATED: 11/19/2025 | BY: Harsh Sharma | COMMENTS: File comment normalization.
 * UPDATED: 02/20/2026 | BY: Harsh Sharma | COMMENTS: Trimmed Note schema to the new five/six-field post contract.
 * FILE DESCRIPTION: SkillSwap Note schema defining marketplace posts stored in MongoDB.
 */
import mongoose from "mongoose";

const noteSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 100 },
  offeredSkills: { type: String, required: true, trim: true, maxlength: 200 },
  desiredSkills: { type: String, required: true, trim: true, maxlength: 200 },
  description: { type: String, required: true, trim: true, maxlength: 500 },
  tags: { type: [String], default: [], index: true },
  difficulty: {
    type: String,
    enum: ["beginner", "intermediate", "hard"],
    default: "intermediate",
    lowercase: true,
    trim: true,
  },
  ownerId: { type: String, index: true },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model("Note", noteSchema);
