import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

import Note from "./models/Note.js";
import User from "./models/User.js";

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use(express.static("public"));

// MongoDB connection
const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb://myuser:mypass@localhost:27017/mydb?authSource=admin";

await mongoose.connect(MONGO_URI, { dbName: "mydb" });
console.log("MongoDB connected");

// ===================== authorizing part =====================

const JWT_SECRET = process.env.JWT_SECRET || "skillswapdeveloper";
const isProd = process.env.NODE_ENV === "production";

function setAuthCookie(res, payload) {
  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
  res.cookie("auth", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

function requireAuth(req, res, next) {
  const token = req.cookies?.auth;
  if (!token) return res.status(401).json({ error: "Unauthorized" });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: "Unauthorized" });
  }
}

// ===================== routes =====================

app.get("/health", (req, res) => res.json({ ok: true }));

// who am i
app.get("/auth/me", (req, res) => {
  const token = req.cookies?.auth;
  if (!token) return res.status(200).json(null);
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    res.json({ id: decoded.id, username: decoded.username });
  } catch {
    res.status(200).json(null);
  }
});

// signup
app.post("/auth/signup", async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res
        .status(400)
        .json({ error: "username and password required" });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ error: "password must be at least 6 chars" });
    }

    const existing = await User.findOne({ username });
    if (existing) {
      return res.status(409).json({ error: "username already taken" });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ username, passwordHash });

    setAuthCookie(res, { id: user._id, username: user.username });
    res.status(201).json({ id: user._id, username: user.username });
  } catch (err) {
    console.error("signup error", err);
    res.status(500).json({ error: "Signup failed" });
  }
});

// login
app.post("/auth/login", async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res
        .status(400)
        .json({ error: "username and password required" });
    }

    const user = await User.findOne({ username });
    if (!user) return res.status(401).json({ error: "invalid credentials" });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: "invalid credentials" });

    setAuthCookie(res, { id: user._id, username: user.username });
    res.json({ id: user._id, username: user.username });
  } catch (err) {
    console.error("login error", err);
    res.status(500).json({ error: "Login failed" });
  }
});

// logout
app.post("/auth/logout", (req, res) => {
  res.clearCookie("auth", {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd
  });
  res.json({ ok: true });
});

// ===================== routes for notes =====================

// list all notes (public)
app.get("/notes", async (req, res) => {
  const notes = await Note.find().sort({ createdAt: -1 });
  res.json(notes);
});

// create a note (must be logged in)
app.post("/notes", requireAuth, async (req, res) => {
  try {
    const { title, author, skill, description, contact } = req.body || {};
    if (!title || !author || !skill || !description || !contact) {
      return res.status(400).json({ error: "All fields are required." });
    }
    const note = await Note.create({
      title,
      author,
      skill,
      description,
      contact
    });
    res.status(201).json(note);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create post." });
  }
});

// delete a note (must be logged in)
app.delete("/notes/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid note id" });
    }
    const deleted = await Note.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ error: "Note not found" });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete note." });
  }
});

// server start

const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server → listening on port ${PORT}`);
});
