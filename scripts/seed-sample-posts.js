// Seed 100 sample posts across SkillSwapXX users.
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Note from "../models/Note.js";
import User from "../models/User.js";

const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb://myuser:mypass@localhost:27017/mydb?authSource=admin";
const DB_NAME = process.env.DB_NAME || "mydb";
const PASSWORD = process.env.SEED_PASSWORD || "password";
const USER_COUNT = 25;
const POST_COUNT = 100;

const namePool = [
  "Alex Kim",
  "Jordan Lee",
  "Taylor Morgan",
  "Casey Nguyen",
  "Riley Patel",
  "Sam Carter",
  "Jamie Rivera",
  "Avery Brooks",
  "Quinn Shah",
  "Cameron Blake",
  "Drew Ellis",
  "Morgan Price",
  "Reese Walker",
  "Parker James",
  "Harper Wells",
  "Devon Ortiz",
  "Skylar Hayes",
  "Rowan Cooper",
  "Ellis Turner",
  "Jules Barrett",
  "Shawn Alvarez",
  "Robin Flores",
  "Dakota Miles",
  "Shiloh Grant",
  "Hayden Rhodes",
];

const offeredPool = [
  "Frontend mentoring",
  "Backend pairing",
  "UX critique",
  "API design review",
  "Database tuning",
  "DevOps setup",
  "Testing strategy",
  "TypeScript guidance",
  "Security checklist",
  "Accessibility audit",
];

const desiredPool = [
  "Cloud cost tips",
  "Mobile patterns",
  "Product storytelling",
  "Career coaching",
  "Design systems",
  "Data modeling",
  "CI/CD hardening",
  "Performance tuning",
  "SEO refresh",
  "Content strategy",
];

const descriptionPool = [
  "Happy to trade weekly sessions and share notes.",
  "Looking for a one-time deep dive and follow-up.",
  "Can swap async feedback and code reviews.",
  "Open to pairing or written feedback, flexible hours.",
  "Prefer weekend sessions; can share sample repos.",
  "Will provide docs and checklists in return.",
];

const tagPool = [
  "test",
  "frontend",
  "backend",
  "design",
  "cloud",
  "devops",
  "security",
  "mobile",
  "testing",
  "database",
  "mentorship",
  "career",
];

const difficulties = ["beginner", "intermediate", "hard"];

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function buildTags() {
  const tags = new Set(["test"]);
  while (tags.size < 3) tags.add(pick(tagPool));
  return Array.from(tags).map((tag) => tag.toLowerCase());
}

async function ensureUser(idx) {
  const username = `SkillSwap${String(idx).padStart(2, "0")}`;
  let user = await User.findOne({ username });
  if (user) return user;
  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const displayName = namePool[(idx - 1) % namePool.length];
  const skills = buildTags().filter((tag) => tag !== "test");
  user = await User.create({ username, passwordHash, displayName, skills });
  return user;
}

async function seed() {
  await mongoose.connect(MONGO_URI, { dbName: DB_NAME });
  console.log(`Connected to ${DB_NAME}`);

  const users = [];
  for (let i = 1; i <= USER_COUNT; i++) {
    users.push(await ensureUser(i));
  }
  console.log(`Users ready: ${users.length}`);

  let created = 0;
  for (let i = 0; i < POST_COUNT; i++) {
    const owner = users[i % users.length];
    await Note.create({
      title: `Sample Skill Swap #${String(i + 1).padStart(3, "0")}`,
      offeredSkills: pick(offeredPool),
      desiredSkills: pick(desiredPool),
      description: pick(descriptionPool),
      tags: buildTags(),
      difficulty: pick(difficulties),
      ownerId: owner._id.toString(),
    });
    created += 1;
  }

  console.log(`Inserted ${created} sample posts with tag "test".`);
}

try {
  await seed();
} catch (err) {
  console.error("Seeding failed:", err);
} finally {
  await mongoose.disconnect();
  process.exit();
}
