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
  },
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
    type: [String],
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
