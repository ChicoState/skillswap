import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  username: { 
  type: String,
  required: true,
  trim: true,
  minlength: 3,
  maxlength: 40,
  unique: true 
},
  passwordHash: { 
    type: String,
    required: true 
  }, // don't store raw passwords
  createdAt: { type: Date, default: Date.now }
});

userSchema.index({ username: 1 }, { unique: true });

export default mongoose.model("User", userSchema);
