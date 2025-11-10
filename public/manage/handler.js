import { apiSignup, apiLogin, apiLogout, apiMe } from "../script/auth.js";

console.log("manage page handler.js loaded");

// tiny helper
const $ = (sel, scope = document) => scope.querySelector(sel);

// refs
const loginOverlay    = $("#loginOverlay");
const loginUserInput  = $("#loginUser");
const loginPassInput  = $("#loginPass");
const loginBtn        = $("#loginBtn");
const signupLink      = $("#signupLink");
const loginError      = $("#loginError");

const whoamiEl        = $("#whoami");        // MAY be null
const createStatus    = $("#createStatus");
const postsList       = $("#managePostsList");
const createPostBtn   = $("#createPostBtn");

let currentUser = null;

// authorization helpers (already implemented on server) 

async function fetchPosts() {
  const res = await fetch("/notes", { credentials: "include" });
  if (!res.ok) return [];
  return res.json();
}

async function createPost(note) {
  const res = await fetch("/notes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(note)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Failed to create post");
  return data;
}

async function deletePost(id) {
  const res = await fetch(`/notes/${id}`, {
    method: "DELETE",
    credentials: "include"
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Failed to delete post");
  return data;
}

// ui helpers

function renderWhoAmI() {
  if (!whoamiEl) return; // safe if element not present
  if (currentUser) {
    whoamiEl.textContent = `Logged in as: ${currentUser.username}`;
  } else {
    whoamiEl.textContent = "";
  }
}

function makePostRow(note) {
  const row = document.createElement("div");
  row.className = "post-row";
  row.dataset.id = note._id;

  row.innerHTML = `
    <div class="post-info">
      <strong>${note.title}</strong><br>
      <small>By ${note.author}</small><br>
      <small>${note.skill}</small><br>
      <small>${note.contact}</small>
    </div>
    <button class="danger-btn">Delete</button>
  `;

  const delBtn = row.querySelector(".danger-btn");
  delBtn.addEventListener("click", async () => {
    try {
      await deletePost(note._id);
      row.remove();
    } catch (err) {
      alert(err.message || "Failed to delete post");
    }
  });

  return row;
}

async function renderPosts() {
  postsList.innerHTML = "";
  const notes = await fetchPosts();
  notes.forEach(n => postsList.appendChild(makePostRow(n)));
}

// authorization workflow

async function refreshMe() {
  try {
    currentUser = await apiMe();
  } catch {
    currentUser = null;
  }

  renderWhoAmI();

  if (currentUser) {
    loginOverlay.style.display = "none";
    await renderPosts();
  } else {
    loginOverlay.style.display = "flex";
  }
}

function setupLogin() {
  loginBtn.addEventListener("click", async () => {
    const username = loginUserInput.value.trim();
    const password = loginPassInput.value.trim();
    loginError.textContent = "";

    if (!username || !password) {
      loginError.textContent = "Enter username and password.";
      return;
    }

    try {
      await apiLogin(username, password);
      await refreshMe();
    } catch (err) {
      loginError.textContent = err.message || "Login failed.";
    }
  });

  loginPassInput.addEventListener("keydown", e => {
    if (e.key === "Enter") loginBtn.click();
  });

  signupLink.addEventListener("click", async e => {
    e.preventDefault();
    const username = loginUserInput.value.trim();
    const password = loginPassInput.value.trim();
    loginError.textContent = "";

    if (!username || !password) {
      loginError.textContent = "Choose username and password to sign up.";
      return;
    }

    try {
      await apiSignup(username, password);
      loginError.textContent = "Account created. You are now logged in.";
      await refreshMe();
    } catch (err) {
      loginError.textContent = err.message || "Signup failed.";
    }
  });
}

// create post

function setupCreate() {
  createPostBtn.addEventListener("click", async () => {
    if (!currentUser) {
      loginOverlay.style.display = "flex";
      loginError.textContent = "Please log in first.";
      return;
    }

    const title        = $("#postTitle").value.trim();
    const author       = $("#postAuthor").value.trim();
    const desiredSkill = $("#postDesired").value.trim();
    const offeredSkill = $("#postOffered").value.trim();
    const contact      = $("#postContact").value.trim();

    createStatus.textContent = "";

    // front-end validation
    if (!title || !author || !desiredSkill || !offeredSkill || !contact) {
      createStatus.textContent = "All fields are required.";
      return;
    }

    const skill = `Offers: ${offeredSkill},  Wants: ${desiredSkill}`;
    const description =
      `${author} offers ${offeredSkill} and is looking for ${desiredSkill}. ` +
      `Contact: ${contact}`;

    const payload = { title, author, skill, description, contact };

    try {
      const saved = await createPost(payload);
      postsList.prepend(makePostRow(saved));
      createStatus.textContent = "Post created!";

      ["#postTitle", "#postAuthor", "#postDesired", "#postOffered", "#postContact"]
        .forEach(sel => {
          const el = $(sel);
          if (el) el.value = "";
        });
    } catch (err) {
      console.error(err);
      createStatus.textContent = err.message || "Failed to create post.";
    }
  });
}

// initialize

async function init() {
  setupLogin();
  setupCreate();
  await refreshMe();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
