import 'dotenv/config';
import express from "express";
import mongoose from "mongoose";
import Note from "./models/Note.js";

const app = express();
app.use(express.json());
app.use(express.static("public"));

// DB connect
const MONGO_URI = process.env.MONGO_URI || "mongodb://myuser:mypass@localhost:27017/mydb?authSource=admin";
await mongoose.connect(MONGO_URI, { dbName: "mydb" });
console.log("MongoDB connected");

// routes
app.get("/", (req, res) => res.send("Backend is working"));
app.get("/health", (req, res) => res.json({ ok: true }));

// notes
app.get("/notes", async (req, res) => {
  const notes = await Note.find().sort({ createdAt: -1 });
  res.json(notes);
});

app.post("/notes", async (req, res) => {
  const note = await Note.create({ title: req.body.title || "Untitled" });
  res.status(201).json(note);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server → listening on port ${PORT}`);
});