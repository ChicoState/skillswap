import 'dotenv/config';
import express from "express";
import mongoose from "mongoose";
import Note from "./models/Note.js";

const app = express();
app.use(express.json());
app.use(express.static("public"));

// MongoDB connection
const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb://myuser:mypass@localhost:27017/mydb?authSource=admin";

await mongoose.connect(MONGO_URI, { dbName: "mydb" });
console.log("MongoDB connected");

// Health check
app.get("/health", (req, res) => res.json({ ok: true }));

// List all notes
app.get("/notes", async (req, res) => {
  const notes = await Note.find().sort({ createdAt: -1 });
  res.json(notes);
});

// Create a note
app.post("/notes", async (req, res) => {
  try {
    const { title, author, skill, description, contact } = req.body;
    if (!title || !author || !skill || !description || !contact) {
      return res.status(400).json({ error: "All fields are required." });
    }
    const note = await Note.create({
      title,
      author,
      skill,
      description,
      contact,
    });
    res.status(201).json(note);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create post." });
  }
});

// Delete a note by ID
app.delete("/notes/:id", async (req, res) => {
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

const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () =>
  console.log(`Server → listening on port ${PORT}`)
);
