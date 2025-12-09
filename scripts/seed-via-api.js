// Seed sample users/posts through the app's HTTP API (no direct DB access needed).
const BASE_URL = process.env.SEED_BASE_URL || "http://localhost:3000";
const PASSWORD = process.env.SEED_PASSWORD || "password";
const USER_COUNT = Number(process.env.SEED_USERS || 25);
const POST_COUNT = Number(process.env.SEED_POSTS || 100);
const PROFILE_IMAGE =
  process.env.SEED_PROFILE_IMAGE || "https://thispersondoesnotexist.com/image";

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

function pad(num, size = 2) {
  return String(num).padStart(size, "0");
}

async function signup(username) {
  const res = await fetch(`${BASE_URL}/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password: PASSWORD }),
  });
  if (res.ok) return res;
  if (res.status === 409) return null; // already exists
  const msg = await res.text();
  throw new Error(`Signup failed for ${username}: ${res.status} ${msg}`);
}

async function login(username) {
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password: PASSWORD }),
  });
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(`Login failed for ${username}: ${res.status} ${msg}`);
  }
  return res;
}

function extractCookie(res) {
  const setCookie = res.headers.get("set-cookie");
  if (!setCookie) throw new Error("No auth cookie returned");
  return setCookie.split(";")[0];
}

async function updateProfile(cookie, displayName, skills) {
  await fetch(`${BASE_URL}/api/account`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookie,
    },
    body: JSON.stringify({
      displayName,
      skills,
      bio: "Sample seeded profile",
      profileImage: PROFILE_IMAGE,
    }),
  });
}

async function createPost(cookie, titleSuffix) {
  const payload = {
    title: `Sample Skill Swap ${titleSuffix}`,
    offeredSkills: pick(offeredPool),
    desiredSkills: pick(desiredPool),
    description: pick(descriptionPool),
    tags: buildTags(),
    difficulty: pick(difficulties),
  };
  const res = await fetch(`${BASE_URL}/notes`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookie,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(
      `Create post failed (${res.status}): ${msg || JSON.stringify(payload)}`,
    );
  }
}

async function seed() {
  let created = 0;
  const perUser = Math.floor(POST_COUNT / USER_COUNT);
  const remainder = POST_COUNT % USER_COUNT;

  for (let i = 1; i <= USER_COUNT; i++) {
    const username = `SkillSwap${pad(i)}`;
    const displayName = namePool[(i - 1) % namePool.length];
    const skills = buildTags().filter((tag) => tag !== "test");

    const signupRes = await signup(username);
    const loginRes = signupRes || (await login(username));
    const cookie = extractCookie(loginRes);

    await updateProfile(cookie, displayName, skills);

    const extra = i <= remainder ? 1 : 0;
    const toCreate = perUser + extra;
    for (let p = 0; p < toCreate; p++) {
      const suffix = `#${pad(created + 1, 3)}`;
      await createPost(cookie, suffix);
      created += 1;
    }
    console.log(
      `${username}: posted ${toCreate} (total ${created}/${POST_COUNT})`,
    );
  }

  console.log(`Done. Created ${created} posts with tag "test".`);
}

seed().catch((err) => {
  console.error("Seeding via API failed:", err);
  process.exitCode = 1;
});
