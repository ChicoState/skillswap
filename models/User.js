/* FILE HEADER
 * AUTHOR: Harsh Sharma | CREATED: 11/11/2025
 * UPDATED: 11/19/2025 | BY: Harsh Sharma | COMMENTS: File comment normalization.
 * FILE DESCRIPTION: SkillSwap User schema storing auth credentials and public profile data.
 */
import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    trim: true,
    minlength: 3,
    maxlength: 40,
  },
  passwordHash: {
    type: String,
    required: true,
  }, // can't store raw passwords :(
  displayName: {
    type: String,
    trim: true,
    maxlength: 80,
    default: function () {
      return this.username;
    },
  },
  profileImage: {
    type: String,
    trim: true,
    default: "/account/default.svg",
  },
  bio: {
    type: String,
    trim: true,
    maxlength: 2000,
    default: "",
  },
  skills: {
    type: [String], // basic string list so we can store quick tags/skills
    default: [],
  },
  reviews: [
    {
      text: { type: String, trim: true, maxlength: 1000 },
      stars: { type: Number, min: 1, max: 5 },
      author: { type: String, trim: true, maxlength: 100 },
      createdAt: { type: Date, default: Date.now },
    },
  ],
  createdAt: { type: Date, default: Date.now },
});

userSchema.index({ username: 1 }, { unique: true });

export default mongoose.model("User", userSchema);
