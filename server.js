/* FILE HEADER
 * AUTHOR: Harsh Sharma | CREATED: 11/11/2025
 * UPDATED: 11/19/2025 | BY: Harsh Sharma | COMMENTS: File comment normalization.
 * UPDATED: 02/20/2026 | BY: Harsh Sharma | COMMENTS: Routed all database access through a single swappable data layer.
 * UPDATED: 02/20/2026 | BY: Harsh Sharma | COMMENTS: Shifted posts to the new offered/desired/tags schema.
 * FILE DESCRIPTION: Express server powering SkillSwap auth, note APIs, and profile routes.
 */
// SkillSwap server: authenticates users, manages notes, and exposes profiles.
import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import path from "path";
import { fileURLToPath } from "url";

import Database from "./data/Database.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Spin up Express and expose the static site alongside the JSON APIs.
const app = express();
app.use(express.json());
app.use(cookieParser());
app.use(express.static("public"));

// MongoDB connection
const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb://myuser:mypass@localhost:27017/mydb?authSource=admin";

const db = new Database({ uri: MONGO_URI, dbName: "mydb" });
await db.connect();
console.log("Database connected");

// ===================== authorizing part =====================

const JWT_SECRET = process.env.JWT_SECRET || "skillswapdeveloper";
const isProd = process.env.NODE_ENV === "production";
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "notpassword123";

// Helper that signs a short-lived JWT and stores it in a cookie.
function setAuthCookie(res, payload) {
  const token = jwt.sign(
    {
      id: payload.id,
      username: payload.username,
      role: payload.role || "user",
    },
    JWT_SECRET,
    { expiresIn: "7d" },
  );
  res.cookie("auth", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

// Middleware for protecting routes that require an authenticated session.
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

function requireAdmin(req, res, next) {
  return requireAuth(req, res, () => {
    if (req.user?.role === "admin") {
      return next();
    }
    return res.status(403).json({ error: "Admin access required." });
  });
}

// Turn a comma or newline separated list of skills into a sanitized array.
function normalizeSkillsInput(value) {
  if (value === undefined) return [];
  const parts = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(/[,|\n]/g)
      : [];
  return parts
    .map((skill) => (skill ?? "").toString().trim())
    .filter(Boolean)
    .map((skill) => skill.slice(0, 60))
    .slice(0, 20);
}

// Validate/sanitize body data coming from the profile editor UI.
function normalizeProfileUpdates(payload = {}) {
  const updates = {};
  if ("displayName" in payload) {
    const displayName = (payload.displayName ?? "").toString().trim();
    if (!displayName) {
      throw new Error("Display name cannot be empty.");
    }
    updates.displayName = displayName.slice(0, 80);
  }
  if ("profileImage" in payload) {
    const profileImage = (payload.profileImage ?? "").toString().trim();
    updates.profileImage = profileImage || "/account/default.svg";
  }
  if ("bio" in payload) {
    const bio = (payload.bio ?? "").toString().trim().slice(0, 2000);
    updates.bio = bio;
  }
  if ("skills" in payload) {
    updates.skills = normalizeSkillsInput(payload.skills);
  }
  return updates;
}

function normalizeTags(value) {
  if (value === undefined) return [];
  const parts = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(/[,|\n]/g)
      : [];
  return parts
    .map((tag) => (tag ?? "").toString().trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 10);
}

function normalizeTagFilters(value) {
  const parts = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(/[,|\n]/g)
      : [];
  return parts
    .map((tag) => (tag ?? "").toString().trim().toLowerCase())
    .filter(Boolean);
}

function escapeRegex(str = "") {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeDifficulty(value) {
  const raw = (value ?? "").toString().trim().toLowerCase();
  if (["beginner", "intermediate", "hard"].includes(raw)) return raw;
  // accept a few aliases
  if (["easy"].includes(raw)) return "beginner";
  if (["adv", "advanced", "expert", "pro"].includes(raw)) return "hard";
  return "intermediate";
}

function normalizeNoteFields(note = {}) {
  const normalized = { ...note };
  if (!normalized.offeredSkills && normalized.skill) {
    const parts = normalized.skill.split("↔").map((p) => p.trim());
    normalized.offeredSkills = parts[0] || normalized.offeredSkills || "";
    normalized.desiredSkills = parts[1] || normalized.desiredSkills || "";
  }
  if (!normalized.desiredSkills) {
    normalized.desiredSkills = normalized.desiredSkills || "";
  }
  if (!normalized.description && normalized.contact) {
    normalized.description = normalized.contact;
  }
  normalized.difficulty = normalizeDifficulty(normalized.difficulty);
  return normalized;
}

// Ensure reviews sent down to the client always have sensible defaults.
function mapReviews(reviews = [], options = {}) {
  if (!Array.isArray(reviews)) return [];
  const providedMap = options.reviewerNames;
  let nameMap = new Map();
  if (providedMap instanceof Map) {
    nameMap = providedMap;
  } else if (providedMap && typeof providedMap === "object") {
    nameMap = new Map(Object.entries(providedMap));
  }

  return reviews.map((review = {}) => {
    const username = review.author || "";
    const displayName =
      (username && nameMap.get(username)) || username || "SkillSwap member";
    return {
      id:
        review._id && typeof review._id === "object" && review._id !== null
          ? review._id.toString()
          : review._id || null,
      text: review.text || "",
      stars: Math.max(1, Math.min(5, Number(review.stars) || 5)),
      author: username,
      authorDisplayName: displayName,
      createdAt: review.createdAt,
    };
  });
}

// Shared user DTO for both the dashboard and public profile endpoints.
function buildPublicUser(user = {}, options = {}) {
  if (!user) return null;
  const skills = Array.isArray(user.skills)
    ? user.skills
        .map((skill) => (skill ?? "").toString().trim())
        .filter(Boolean)
        .map((skill) => skill.slice(0, 60))
    : [];
  return {
    id:
      typeof user._id === "object" && user._id !== null
        ? user._id.toString()
        : (user._id ?? null),
    username: user.username,
    displayName: user.displayName || user.username,
    profileImage: user.profileImage || "/account/default.svg",
    bio: user.bio || "",
    skills,
    reviews: mapReviews(user.reviews, {
      reviewerNames: options.reviewerNames,
    }),
  };
}

// ===================== routes =====================

app.get("/health", (req, res) => res.json({ ok: true }));

// quick helper endpoint used by the frontend to check cookie auth state
app.get("/auth/me", (req, res) => {
  const token = req.cookies?.auth;
  if (!token) return res.status(200).json(null);
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    res.json({
      id: decoded.id,
      username: decoded.username,
      role: decoded.role || "user",
    });
  } catch {
    res.status(200).json(null);
  }
});

// signup → create the user, hash the password, and log them in immediately
app.post("/auth/signup", async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ error: "username and password required" });
    }
    if (username === ADMIN_USERNAME) {
      return res.status(400).json({ error: "username already taken" });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ error: "password must be at least 6 chars" });
    }

    const existing = await db.findUserByUsername(username);
    if (existing) {
      return res.status(409).json({ error: "username already taken" });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await db.createUser({
      username,
      passwordHash,
      displayName: username,
    });

    setAuthCookie(res, {
      id: user._id,
      username: user.username,
      role: "user",
    });
    res
      .status(201)
      .json({ id: user._id, username: user.username, role: "user" });
  } catch (err) {
    console.error("signup error", err);
    res.status(500).json({ error: "Signup failed" });
  }
});

// login → verify credentials and issue a new auth cookie
app.post("/auth/login", async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ error: "username and password required" });
    }

    if (username === ADMIN_USERNAME) {
      if (password !== ADMIN_PASSWORD) {
        return res.status(401).json({ error: "invalid credentials" });
      }
      setAuthCookie(res, { id: "admin", username, role: "admin" });
      return res.json({ id: "admin", username, role: "admin" });
    }

    const user = await db.findUserByUsername(username, { lean: false });
    if (!user) return res.status(401).json({ error: "invalid credentials" });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: "invalid credentials" });

    setAuthCookie(res, {
      id: user._id,
      username: user.username,
      role: "user",
    });
    res.json({ id: user._id, username: user.username, role: "user" });
  } catch (err) {
    console.error("login error", err);
    res.status(500).json({ error: "Login failed" });
  }
});

// logout → drop the JWT so future requests are anonymous
app.post("/auth/logout", (req, res) => {
  res.clearCookie("auth", {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
  });
  res.json({ ok: true });
});

// ===================== routes for notes =====================

// list all notes (public). Optional query params allow search or user-only view.
app.get("/notes", async (req, res) => {
  const {
    q,
    mine,
    title,
    difficulty,
    tags,
    limit: limitParam,
    offset: offsetParam,
  } = req.query || {};
  const wantsOwn =
    typeof mine !== "undefined" &&
    ["1", "true", "yes"].includes(String(mine).toLowerCase());

  const conditions = [];
  if (q) {
    conditions.push({
      $or: [
        { title: { $regex: q, $options: "i" } },
        { offeredSkills: { $regex: q, $options: "i" } },
        { desiredSkills: { $regex: q, $options: "i" } },
        { description: { $regex: q, $options: "i" } },
        { tags: { $regex: q, $options: "i" } },
      ],
    });
  }

  if (title) {
    conditions.push({
      title: { $regex: title, $options: "i" },
    });
  }

  if (difficulty) {
    const normalizedDifficulty = normalizeDifficulty(difficulty);
    if (normalizedDifficulty === "intermediate") {
      conditions.push({
        $or: [
          { difficulty: normalizedDifficulty },
          { difficulty: { $exists: false } },
          { difficulty: "" },
          { difficulty: null },
        ],
      });
    } else {
      conditions.push({ difficulty: normalizedDifficulty });
    }
  }

  if (tags) {
    const normalizedTags = normalizeTagFilters(tags);
    if (normalizedTags.length) {
      const tagRegexes = normalizedTags.map(
        (tag) => new RegExp(`^${escapeRegex(tag)}$`, "i"),
      );
      conditions.push({ tags: { $all: tagRegexes } });
    }
  }

  if (wantsOwn) {
    const token = req.cookies?.auth;
    if (!token) return res.status(401).json({ error: "Unauthorized" });
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      conditions.push({ ownerId: decoded.id });
    } catch (err) {
      return res.status(401).json({ error: "Unauthorized" });
    }
  }

  let filter = {};
  if (conditions.length === 1) filter = conditions[0];
  else if (conditions.length > 1) filter = { $and: conditions };

  const limit = Math.min(Math.max(parseInt(limitParam, 10) || 0, 1), 50);
  const offset = Math.max(parseInt(offsetParam, 10) || 0, 0);

  const notes = await db.listNotes(filter, {
    limit,
    offset,
  });

  const ownerIds = [
    ...new Set(
      notes
        .map((note) =>
          note.ownerId && typeof note.ownerId === "object"
            ? note.ownerId.toString()
            : note.ownerId,
        )
        .filter(Boolean),
    ),
  ];

  const ownersById = new Map();
  if (ownerIds.length) {
    const owners = await db.findUsersByIds(ownerIds, {
      select: "username displayName",
    });
    owners.forEach((owner) => {
      if (owner?._id) {
        ownersById.set(owner._id.toString(), owner);
      }
    });
  }

  const usernamesNeedingLookup = [
    ...new Set(
      notes
        .filter((note) => !note.ownerId && note.authorUsername)
        .map((note) => note.authorUsername),
    ),
  ];
  const usersByUsername = new Map();
  if (usernamesNeedingLookup.length) {
    const fallbackUsers = await db.findUsersByUsernames(
      usernamesNeedingLookup,
      {
        select: "username displayName",
      },
    );
    fallbackUsers.forEach((user) => {
      if (user?.username) {
        usersByUsername.set(user.username, user);
      }
    });
  }

  const decorated = notes.map((note) => {
    const normalized = normalizeNoteFields(note);
    const ownerKey =
      normalized.ownerId && typeof normalized.ownerId === "object"
        ? normalized.ownerId.toString()
        : normalized.ownerId;
    const owner =
      (ownerKey && ownersById.get(ownerKey)) ||
      (normalized.authorUsername &&
        usersByUsername.get(normalized.authorUsername));
    const authorUsername = owner?.username || normalized.authorUsername || "";
    const authorDisplayName =
      owner?.displayName || authorUsername || "SkillSwap member";
    return {
      ...normalized,
      authorUsername,
      authorDisplayName,
    };
  });

  res.json(decorated);
});

// create a note (must be logged in)
app.post("/notes", requireAuth, async (req, res) => {
  try {
    const {
      title: rawTitle,
      offeredSkills: rawOffered,
      offeredSkill,
      desiredSkills: rawDesired,
      desiredSkill,
      skill: legacySkill,
      description: rawDescription,
      contact: legacyContact,
      tags = [],
      difficulty: rawDifficulty,
    } = req.body || {};
    const coerce = (value) =>
      Array.isArray(value)
        ? value
            .map((item) => (item ?? "").toString().trim())
            .filter(Boolean)
            .join(", ")
        : (value ?? "").toString().trim();

    const title = coerce(rawTitle);
    const offeredSkills =
      coerce(rawOffered) ||
      coerce(offeredSkill) ||
      coerce(legacySkill).split(" ↔ ")[0] ||
      "";
    const desiredSkills =
      coerce(rawDesired) ||
      coerce(desiredSkill) ||
      coerce(legacySkill).split(" ↔ ")[1] ||
      "";
    const description = coerce(rawDescription) || coerce(legacyContact);
    const difficulty = normalizeDifficulty(rawDifficulty);
    const safeTitle = title || "Untitled skill swap";
    const safeOffered = offeredSkills || "Unspecified offering";
    const safeDesired = desiredSkills || "Unspecified request";
    const safeDescription = description || "No description provided.";
    const owner = await db.findUserById(req.user.id, {
      select: "username displayName",
    });
    const resolvedUsername = owner?.username || req.user.username;
    const resolvedDisplayName =
      owner?.displayName || resolvedUsername || "SkillSwap member";
    const note = await db.createNote({
      title: safeTitle,
      offeredSkills: safeOffered,
      desiredSkills: safeDesired,
      description: safeDescription,
      tags: normalizeTags(tags),
      difficulty,
      ownerId: String(req.user.id),
    });
    res.status(201).json({
      ...note,
      authorUsername: resolvedUsername,
      authorDisplayName: resolvedDisplayName,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create post." });
  }
});

// delete a note (must be logged in)
app.delete("/notes/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!db.isValidId(id)) {
      return res.status(400).json({ error: "Invalid note id" });
    }
    const note = await db.getNoteById(id);
    if (!note) return res.status(404).json({ error: "Note not found" });
    const ownerId = note.ownerId ? String(note.ownerId) : null;
    const isOwner = ownerId && ownerId === String(req.user.id);
    const isAdmin = req.user?.role === "admin";
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ error: "Not authorized to delete note." });
    }
    await db.deleteNoteById(id);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete note." });
  }
});

// delete every note (admin only)
app.delete("/admin/notes", requireAdmin, async (req, res) => {
  try {
    const deletedCount = await db.deleteAllNotes();
    res.json({ ok: true, deleted: deletedCount });
  } catch (err) {
    console.error("Admin purge failed", err);
    res.status(500).json({ error: "Failed to delete posts." });
  }
});

// account profile APIs (used on /account dashboard)
app.get("/api/account", requireAuth, async (req, res) => {
  try {
    const user = await db.findUserById(req.user.id);
    if (!user) return res.status(404).json({ error: "User not found." });
    res.json(buildPublicUser(user));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load account." });
  }
});

app.put("/api/account", requireAuth, async (req, res) => {
  let updates;
  try {
    updates = normalizeProfileUpdates(req.body || {});
  } catch (err) {
    return res
      .status(400)
      .json({ error: err.message || "Invalid profile update." });
  }

  if (!Object.keys(updates).length) {
    return res.status(400).json({ error: "No changes provided." });
  }

  try {
    const user = await db.updateUserById(req.user.id, updates);
    if (!user) return res.status(404).json({ error: "User not found." });
    res.json(buildPublicUser(user));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update profile." });
  }
});

// allow logged-in users to leave reviews on a public profile
app.post("/api/users/:username/reviews", requireAuth, async (req, res) => {
  try {
    const { username } = req.params;
    const { text, stars } = req.body || {};
    const cleanText = (text ?? "").toString().trim().slice(0, 1000);
    if (!cleanText) {
      return res.status(400).json({ error: "Review text is required." });
    }
    if (username === req.user.username) {
      return res.status(400).json({ error: "You cannot review yourself." });
    }
    const rating = Math.max(1, Math.min(5, Number(stars) || 5));
    const review = {
      text: cleanText,
      stars: rating,
      author: req.user.username,
      createdAt: new Date(),
    };

    const user = await db.findUserByUsername(username);
    if (!user) return res.status(404).json({ error: "User not found." });
    const alreadyLeft = (user.reviews || []).some(
      (r) => r.author && r.author === req.user.username,
    );
    if (alreadyLeft) {
      return res.status(400).json({ error: "You already left a review." });
    }
    const updated = await db.addReview(username, review);
    if (!updated) {
      return res.status(500).json({ error: "Failed to submit review." });
    }
    res.json({ ok: true, review });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to submit review." });
  }
});

// allow reviewers to rescind their own review
app.delete("/api/users/:username/reviews", requireAuth, async (req, res) => {
  try {
    const { username } = req.params;
    if (username === req.user.username) {
      return res
        .status(400)
        .json({ error: "You cannot rescind reviews on yourself." });
    }
    const user = await db.findUserByUsername(username);
    if (!user) return res.status(404).json({ error: "User not found." });
    const removed = await db.removeReview(username, req.user.username);
    if (removed === false) {
      return res.status(404).json({ error: "No review to remove." });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to remove review." });
  }
});

// public profile API (read-only data for /account/u/:username)
app.get("/api/users/:username", async (req, res) => {
  try {
    const { username } = req.params;

    const user = await db.findUserByUsername(username);
    if (!user) return res.status(404).send("User not found.");

    const reviewerUsernames = Array.isArray(user.reviews)
      ? [
          ...new Set(
            user.reviews
              .map((review) => review.author)
              .filter((author) => !!author),
          ),
        ]
      : [];
    let reviewerNames = new Map();
    if (reviewerUsernames.length) {
      const reviewers = await db.findUsersByUsernames(reviewerUsernames, {
        select: "username displayName",
      });
      reviewerNames = new Map(
        reviewers.map((reviewer) => [
          reviewer.username,
          reviewer.displayName || reviewer.username,
        ]),
      );
    }

    const safeUser = buildPublicUser(user, { reviewerNames });

    const recentPost = await db.findRecentNoteForUser({
      ownerId:
        typeof user._id === "object" && user._id !== null
          ? user._id.toString()
          : user._id,
      username,
    });

    res.json({
      ...safeUser,
      recentPost: recentPost
        ? {
            title: recentPost.title,
            description: recentPost.description,
            createdAt: recentPost.createdAt,
          }
        : null,
      recentPosts: await db.listNotes(
        {
          $or: [
            { ownerId: user._id },
            { author: username },
            { authorUsername: username },
          ],
        },
        { limit: 8 },
      ),
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to load profile.");
  }
});

// serve /account/u/:username profile page
app.get("/account/u/:username", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "account", "u", "index.html"));
});

// server start

const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server → listening on port ${PORT}`);
});
