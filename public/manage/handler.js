import { apiLogin, apiMe, apiSignup } from "../script/auth.js";

console.log("manage page handler.js loaded");

function q(s, p = document) {
  return p.querySelector(s);
}

const overlay = q("#loginOverlay");
const loginError = q("#loginError");
const loginBtn = q("#loginBtn");
const signupLink = q("#signupLink");
const loginHeading = q("#loginHeading");
const authPrompt = q("#authPrompt");

let loggedIn = false;
let authMode = "login";

const NOTES_URL = "/notes";

async function requestJSON(url, options = {}) {
  const res = await fetch(url, {
    credentials: "include",
    ...options,
  });

  const hasBody = res.status !== 204;
  let payload = null;
  if (hasBody) {
    const raw = await res.text();
    if (raw) {
      try {
        payload = JSON.parse(raw);
      } catch {
        payload = raw;
      }
    }
  }

  if (!res.ok) {
    const msg =
      (payload && payload.error) ||
      (typeof payload === "string" && payload.trim()) ||
      `Request failed (${res.status})`;
    throw new Error(msg);
  }

  return payload;
}

async function fetchPosts() {
  return requestJSON(NOTES_URL);
}

function buildPayload(p) {
  const skillParts = [p.offeredSkill, p.desiredSkill].filter((s) => !!s);
  const descriptionParts = [];
  if (p.desiredSkill) descriptionParts.push(`Wants: ${p.desiredSkill}`);
  if (p.offeredSkill) descriptionParts.push(`Offers: ${p.offeredSkill}`);
  const description =
    descriptionParts.join(" • ") || p.description || "Skill swap listing";

  return {
    title: p.title || "Untitled skill swap",
    author: p.author || "Anonymous",
    skill: skillParts.join(" ↔ ") || p.skill || "Skill swap",
    description,
    contact: p.contact || "Not provided",
  };
}

async function createPost(p) {
  return requestJSON(NOTES_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(buildPayload(p)),
  });
}

async function deletePost(id) {
  await requestJSON(`${NOTES_URL}/${id}`, { method: "DELETE" });
}

async function loadAndRenderPosts(errorTarget) {
  try {
    const notes = await fetchPosts();
    renderPosts(notes);
    if (errorTarget) errorTarget.textContent = "";
  } catch (err) {
    console.error("Failed to load posts", err);
    if (errorTarget) {
      errorTarget.textContent = err.message || "Failed to load posts.";
    }
  }
}

//UI rendering
function addPost(p) {
  const list = q("#managePostsList");
  const row = document.createElement("div");
  row.className = "post-row";
  row.innerHTML = `
    <div>
      <strong>${p.title}</strong><br>
      <small>By ${p.author || "Unknown"}</small><br>
      <small>${p.skill || "Skill info unavailable"}</small><br>
      <small>${p.description || ""}</small>
    </div>
    <button class="danger-btn" data-id="${p._id || p.id}">Delete</button>
  `;
  row.querySelector("button").addEventListener("click", async () => {
    try {
      await deletePost(p._id || p.id);
      row.remove();
    } catch (deleteErr) {
      console.error("Delete failed", deleteErr);
      loginError.textContent = "Failed to delete post.";
    }
  });
  list.prepend(row);
}

function renderPosts(arr) {
  q("#managePostsList").innerHTML = "";
  arr.forEach(addPost);
}

async function checkSession() {
  try {
    const me = await apiMe();
    if (me) {
      loggedIn = true;
      overlay.style.display = "none";
      await loadAndRenderPosts();
    } else {
      loggedIn = false;
      overlay.style.display = "flex";
      setAuthMode("login");
    }
  } catch (err) {
    console.error("Session check failed", err);
  }
}

function setAuthMode(mode) {
  authMode = mode === "signup" ? "signup" : "login";
  if (authMode === "signup") {
    if (loginHeading) loginHeading.textContent = "Create an account";
    loginBtn.textContent = "Sign up";
    if (authPrompt) authPrompt.textContent = "Already have an account?";
    signupLink.textContent = "Log in";
  } else {
    if (loginHeading) loginHeading.textContent = "Login required";
    loginBtn.textContent = "Login";
    if (authPrompt) authPrompt.textContent = "Don't have an account?";
    signupLink.textContent = "Sign up";
  }
}

//login setup
function setupLogin() {
  loginBtn.addEventListener("click", async () => {
    const u = q("#loginUser").value.trim();
    const p = q("#loginPass").value.trim();
    if (!u || !p) {
      loginError.textContent = "Please enter a username and password.";
      return;
    }
    loginError.textContent = "";
    loginBtn.disabled = true;
    const originalLabel = loginBtn.textContent;
    loginBtn.textContent =
      authMode === "signup" ? "Signing up..." : "Logging in...";
    try {
      if (authMode === "signup") {
        await apiSignup(u, p);
        loginError.textContent = "Account created! You're now logged in.";
      } else {
        await apiLogin(u, p);
      }
      loggedIn = true;
      overlay.style.display = "none";
      setAuthMode("login");
      await loadAndRenderPosts(loginError);
    } catch (loginErr) {
      console.error("Login failed", loginErr);
      loginError.textContent = loginErr.message || "Login failed.";
    } finally {
      loginBtn.disabled = false;
      loginBtn.textContent = originalLabel;
    }
  });

  q("#loginPass").addEventListener("keydown", (e) => {
    if (e.key === "Enter") loginBtn.click();
  });

  signupLink.addEventListener("click", (e) => {
    e.preventDefault();
    const nextMode = authMode === "login" ? "signup" : "login";
    setAuthMode(nextMode);
    loginError.textContent = "";
  });
}

//post creation
function setupCreate() {
  q("#createPostBtn").addEventListener("click", async () => {
    if (!loggedIn) {
      overlay.style.display = "flex";
      loginError.textContent = "Please log in first.";
      return;
    }

    const post = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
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

    try {
      const created = await createPost(post);
      addPost(created);
      st.textContent = "Post created successfully!";
    } catch (createErr) {
      console.error(createErr);
      st.textContent = createErr.message || "Failed to create post.";
    }

    [
      "#postTitle",
      "#postAuthor",
      "#postDesired",
      "#postOffered",
      "#postContact",
    ].forEach((s) => {
      const el = q(s);
      if (el) el.value = "";
    });
  });
}

//init
function init() {
  setupLogin();
  setupCreate();
  //show login first if not logged in
  overlay.style.display = "flex";
  setAuthMode("login");
  checkSession();
}

if (document.readyState === "loading")
  document.addEventListener("DOMContentLoaded", init);
else init();
