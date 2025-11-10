console.log("manage page handler.js loaded");

function q(s, p = document) {
  return p.querySelector(s);
}

// login elements
const overlay = q("#loginOverlay");
const err = q("#loginError");
const loginBtn = q("#loginBtn");
const signupLink = q("#signupLink");

let loggedIn = false;
let registeredUsers = { local: "local" };

// backend hooks 
async function fetchPosts() {
  const res = await fetch("/notes");
  if (!res.ok) throw new Error("Failed to fetch notes");
  const notes = await res.json();
  return notes.map((n) => ({
    id: n._id,
    title: n.title,
    author: n.author,
    offeredSkill: n.skill,
    desiredSkill: n.skill,
    contact: n.contact,
  }));
}

async function createPost(p) {
  const combinedSkill = [p.offeredSkill, p.desiredSkill]
    .filter(Boolean)
    .join(" for ");

  const body = {
    title: p.title,
    author: p.author,
    skill: combinedSkill,
    description: "—",
    contact: p.contact,
  };

  const res = await fetch("/notes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error("Failed to create note");
  const created = await res.json();

  return {
    id: created._id,
    title: created.title,
    author: created.author,
    offeredSkill: created.skill,
    contact: created.contact,
  };
}

async function deletePost(id) {
  const res = await fetch(`/notes/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete note");
  return true;
}

// UI rendering
function addPost(p) {
  const list = q("#managePostsList");
  const row = document.createElement("div");
  row.className = "post-row";
  row.innerHTML = `
    <div>
      <strong>${p.title}</strong><br>
      <small>By ${p.author || "Unknown"}</small><br>
      <small>${p.offeredSkill || "—"}</small>
    </div>
    <button class="danger-btn" data-id="${p.id}">Delete</button>
  `;

  // delete button
  row.querySelector("button").addEventListener("click", async () => {
    if (!confirm("Delete this post?")) return;
    await deletePost(p.id);
    row.remove();
  });

  list.prepend(row);
}

function renderPosts(arr) {
  q("#managePostsList").innerHTML = "";
  arr.forEach(addPost);
}

// login/signup
async function login(u, p) {
  return registeredUsers[u] === p;
}
async function signup(u, p) {
  if (registeredUsers[u]) {
    err.textContent = "Username already exists.";
    return false;
  }
  registeredUsers[u] = p;
  return true;
}

function setupLogin() {
  loginBtn.addEventListener("click", async () => {
    const u = q("#loginUser").value.trim();
    const p = q("#loginPass").value.trim();
    if (await login(u, p)) {
      loggedIn = true;
      overlay.style.display = "none";
      renderPosts(await fetchPosts());
    } else {
      err.textContent = "Invalid credentials.";
    }
  });

  q("#loginPass").addEventListener("keydown", (e) => {
    if (e.key === "Enter") loginBtn.click();
  });

  signupLink.addEventListener("click", async (e) => {
    e.preventDefault();
    const u = q("#loginUser").value.trim();
    const p = q("#loginPass").value.trim();
    if (!u || !p) {
      err.textContent = "Enter a username and password to sign up.";
      return;
    }
    if (await signup(u, p)) {
      err.textContent = "Account created! You can now log in.";
    }
  });
}

// create post
function setupCreate() {
  q("#createPostBtn").addEventListener("click", async () => {
    if (!loggedIn) {
      overlay.style.display = "flex";
      err.textContent = "Please log in first.";
      return;
    }

    const post = {
      title: q("#postTitle").value.trim(),
      author: q("#postAuthor").value.trim(),
      desiredSkill: q("#postDesired").value.trim(),
      offeredSkill: q("#postOffered").value.trim(),
      contact: q("#postContact").value.trim(),
    };

    const st = q("#createStatus");
    if (!post.title) {
      st.textContent = "Title required.";
      return;
    }

    const created = await createPost(post);
    addPost(created);
    st.textContent = "Post created successfully!";

    ["#postTitle", "#postAuthor", "#postDesired", "#postOffered", "#postContact"]
    .forEach(
      (s) => (q(s).value = "")
    );
  });
}

// init
function init() {
  setupLogin();
  setupCreate();
  overlay.style.display = "flex";
}
if (document.readyState === "loading")
  document.addEventListener("DOMContentLoaded", init);
else init();
