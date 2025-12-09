/* FILE HEADER
 * AUTHOR: Harsh Sharma | CREATED: 11/11/2025
 * UPDATED: 11/19/2025 | BY: Harsh Sharma | COMMENTS: File comment normalization.
 * UPDATED: 02/20/2026 | BY: Harsh Sharma | COMMENTS: Updated post creation/management to new field set with tags.
 * FILE DESCRIPTION: Account dashboard script for editing profiles and managing posts.
 */
import LoginController from "../script/controllers/LoginController.js";
import UserController from "../script/controllers/UserController.js";

// Endpoints the page hits for profile data + notes.
const NOTES_URL = "/notes";
const ADMIN_NOTES_URL = "/admin/notes";
const DEFAULT_AVATAR = "/account/default.svg";
const loginController = new LoginController();
const userController = new UserController();

function q(sel, root = document) {
  return root.querySelector(sel);
}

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

function skillsToInput(skills = []) {
  if (!Array.isArray(skills) || !skills.length) return "";
  return skills.join(", ");
}

function parseTagsInput(value) {
  if (!value) return [];
  const parts = Array.isArray(value) ? value : `${value}`.split(/[,\n]/g);
  return parts.map((item) => item.trim()).filter(Boolean);
}

function normalizeDifficulty(value) {
  const raw = (value ?? "").toString().trim().toLowerCase();
  if (["beginner", "intermediate", "hard"].includes(raw)) return raw;
  if (["easy"].includes(raw)) return "beginner";
  if (["adv", "advanced", "expert", "pro"].includes(raw)) return "hard";
  return "intermediate";
}

function formatDifficultyLabel(value) {
  const normalized = normalizeDifficulty(value);
  if (normalized === "beginner") return "Beginner";
  if (normalized === "hard") return "Hard";
  return "Intermediate";
}

function setStatus(el, message, state = "") {
  if (!el) return;
  el.textContent = message;
  if (state) el.dataset.state = state;
  else delete el.dataset.state;
}

function autoResizeTextarea(el) {
  if (!el) return;
  const computed = window.getComputedStyle(el);
  const minHeight =
    parseFloat(computed.minHeight || "0") || el.clientHeight || 80;
  const resize = () => {
    el.style.height = "auto";
    el.style.height = `${Math.max(el.scrollHeight, minHeight)}px`;
  };
  el.addEventListener("input", resize);
  resize();
}

function applyAvatarPreview(rawValue = "") {
  const trimmed = rawValue.trim();
  const hasCustom = !!trimmed && trimmed !== DEFAULT_AVATAR;
  const displayUrl = hasCustom ? trimmed : DEFAULT_AVATAR;
  if (profileImagePreview) {
    profileImagePreview.src = displayUrl;
    profileImagePreview.style.display = hasCustom ? "block" : "none";
  }
  if (profileImageWrap) {
    profileImageWrap.classList.toggle("has-image", hasCustom);
  }
}

async function fetchPosts(mine = false) {
  const qs = mine ? "?mine=1" : "";
  return requestJSON(`${NOTES_URL}${qs}`);
}

async function createPost(input) {
  return requestJSON(NOTES_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(buildPayload(input)),
  });
}

async function deletePost(id) {
  await requestJSON(`${NOTES_URL}/${id}`, { method: "DELETE" });
}

function buildPayload(p) {
  const offered = (p.offeredSkills || "").trim();
  const desired = (p.desiredSkills || "").trim();
  const legacySkill =
    [offered, desired].filter(Boolean).join(" ↔ ") || offered || desired;
  const contactInfo = (p.description || "Skill swap listing").trim();
  const authorName = (p.author || "").toString().trim() || deriveAuthorName();

  return {
    title: (p.title || "Untitled skill swap").trim(),
    offeredSkills: offered,
    desiredSkills: desired,
    description: contactInfo,
    tags: parseTagsInput(p.tags),
    difficulty: normalizeDifficulty(p.difficulty),
    // Legacy fields to keep backward compatibility with older backend expectations.
    skill: legacySkill,
    contact: contactInfo,
    author: authorName,
  };
}

const overlay = q("#loginOverlay");
const loginError = q("#loginError");
const loginBtn = q("#loginBtn");
const signupLink = q("#signupLink");
const loginHeading = q("#loginHeading");
const authPrompt = q("#authPrompt");
const profileStatus = q("#profileStatus");
const createStatus = q("#createStatus");
const postsEmpty = q("#postsEmpty");
const profileImageInput = q("#profileImageInput");
const profileImagePreview = q("#profileImagePreview");
const profileImageWrap = q("#profileImageWrap");
const viewProfileBtn = q("#viewProfileBtn");
const logoutBtn = q("#logoutBtn");
const adminPanel = q("#adminPanel");
const adminStatus = q("#adminStatus");
const purgePostsBtn = q("#purgePostsBtn");
const adminPostsList = q("#adminPostsList");
const adminPostsEmpty = q("#adminPostsEmpty");
const adminPostsCount = q("#adminPostsCount");
const adminPostsReloadBtn = q("#adminPostsReloadBtn");
const userPanels = document.querySelectorAll("[data-user-panel]");

let loggedIn = false;
let authMode = "login";
let currentUser = null;
let isAdminSession = false;
let adminPostsCache = [];

function deriveAuthorName() {
  const displayName = (currentUser?.displayName || "").toString().trim();
  if (displayName) return displayName;
  const username = (currentUser?.username || "").toString().trim();
  return username || "";
}

function setAuthMode(mode) {
  authMode = mode === "signup" ? "signup" : "login";
  if (authMode === "signup") {
    if (loginHeading) loginHeading.textContent = "Create an account";
    if (loginBtn) loginBtn.textContent = "Sign up";
    if (authPrompt) authPrompt.textContent = "Already have an account?";
    if (signupLink) signupLink.textContent = "Log in";
  } else {
    if (loginHeading) loginHeading.textContent = "Login required";
    if (loginBtn) loginBtn.textContent = "Login";
    if (authPrompt) authPrompt.textContent = "Don't have an account?";
    if (signupLink) signupLink.textContent = "Sign up";
  }
}

function toggleOverlay(show) {
  if (!overlay) return;
  overlay.style.display = show ? "flex" : "none";
}

function setLogoutVisibility(show) {
  if (!logoutBtn) return;
  logoutBtn.hidden = !show;
  if (!show) {
    logoutBtn.disabled = false;
  }
}

function updateProfileButton(profile) {
  if (!viewProfileBtn) return;
  if (profile?.username) {
    viewProfileBtn.disabled = false;
    viewProfileBtn.onclick = () => {
      window.location.href = `/account/u/${encodeURIComponent(profile.username)}`;
    };
  } else {
    viewProfileBtn.disabled = true;
    viewProfileBtn.onclick = null;
  }
}

function fillProfileForm(profile) {
  const usernameEl = q("#profileUsername");
  if (usernameEl && profile?.username) {
    usernameEl.textContent = `@${profile.username}`;
  }

  const nameInput = q("#displayName");
  if (nameInput) nameInput.value = profile?.displayName || "";

  const rawImage = profile?.profileImage || "";
  const hasCustom = rawImage && rawImage !== DEFAULT_AVATAR;
  if (profileImageInput) profileImageInput.value = hasCustom ? rawImage : "";
  applyAvatarPreview(rawImage);

  const bioInput = q("#profileBio");
  if (bioInput) bioInput.value = profile?.bio || "";

  const skillsInput = q("#skillsInput");
  if (skillsInput) skillsInput.value = skillsToInput(profile?.skills);

  updateProfileButton(profile);
}

async function loadProfile() {
  const result = await userController.fetchProfile();
  if (!result.ok) {
    const message =
      result.error || userController.getError() || "Failed to load profile.";
    console.error("Failed to load profile", new Error(message));
    setStatus(profileStatus, message, "error");
    return;
  }
  currentUser = result.profile;
  fillProfileForm(result.profile);
  setStatus(profileStatus, "", "");
}

function parseProfileForm() {
  const displayName = q("#displayName")?.value || "";
  const bio = q("#profileBio")?.value || "";
  const skills = q("#skillsInput")?.value || "";
  const profileImage = profileImageInput?.value || "";
  return { displayName, bio, skills, profileImage };
}

// editing for display name, bio, and skills.
function setupProfileForm() {
  const form = q("#profileForm");
  if (!form) return;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!loggedIn) {
      toggleOverlay(true);
      return;
    }
    if (isAdminSession) {
      setStatus(profileStatus, "Admin users cannot update profiles.", "error");
      return;
    }
    const payload = parseProfileForm();
    setStatus(profileStatus, "Saving profile...", "");
    const submitBtn = form.querySelector("button");
    submitBtn?.setAttribute("disabled", "true");
    try {
      const result = await userController.updateProfile(payload);
      if (!result.ok) {
        setStatus(
          profileStatus,
          result.error ||
            userController.getError() ||
            "Failed to update profile.",
          "error",
        );
        return;
      }
      currentUser = result.profile;
      fillProfileForm(result.profile);
      setStatus(profileStatus, "Profile updated!", "success");
    } catch (err) {
      console.error("Profile update failed", err);
      setStatus(
        profileStatus,
        err.message || "Failed to update profile.",
        "error",
      );
    } finally {
      submitBtn?.removeAttribute("disabled");
    }
  });
}

// Render a single note row with an inline delete button.
function addPostRow(note) {
  const list = q("#managePostsList");
  if (!list) return;
  const row = document.createElement("div");
  row.className = "post-row";
  const skillString = note.skill || "";
  const splitSkill = skillString
    ? skillString.split("↔").map((p) => p.trim())
    : [];
  const offered = note.offeredSkills || splitSkill[0] || "";
  const wants = note.desiredSkills || splitSkill[1] || "";
  const description = note.description || note.contact || "";
  const difficulty = formatDifficultyLabel(note.difficulty);
  const tags =
    Array.isArray(note.tags) && note.tags.length
      ? `Tags: ${note.tags.join(", ")}`
      : "";
  row.innerHTML = `
    <div>
      <strong>${note.title || "Untitled"}</strong><br>
      <small>Offers: ${offered || "?"}</small><br>
      <small>Wants: ${wants || "?"}</small><br>
      <small>Level: ${difficulty}</small><br>
      <small>${description}</small><br>
      <small>${tags}</small>
    </div>
    <button class="danger-btn" data-id="${note._id || note.id}">Delete</button>
  `;
  const btn = row.querySelector("button");
  if (btn) {
    btn.addEventListener("click", async () => {
      try {
        await deletePost(note._id || note.id);
        row.remove();
        if (!q("#managePostsList").children.length) {
          toggleEmptyState(true);
        }
      } catch (err) {
        console.error("Delete failed", err);
        setStatus(
          createStatus,
          err.message || "Failed to delete post.",
          "error",
        );
      }
    });
  }
  list.prepend(row);
}

function toggleEmptyState(show) {
  if (postsEmpty) {
    postsEmpty.style.display = show ? "block" : "none";
  }
}

// Replace the "Your posts" list with whatever was fetched from the API.
function renderPosts(notes) {
  const list = q("#managePostsList");
  if (!list) return;
  list.innerHTML = "";
  if (!notes || !notes.length) {
    toggleEmptyState(true);
    return;
  }
  toggleEmptyState(false);
  notes.forEach((note) => addPostRow(note));
}

// setting up admin posts
function addAdminPostRow(note) {
  if (!adminPostsList) return;
  const row = document.createElement("div");
  row.className = "admin-post-row";
  const author =
    note.authorDisplayName || note.authorUsername || note.author || "Unknown";
  const skillString = note.skill || "";
  const splitSkill = skillString
    ? skillString.split("↔").map((p) => p.trim())
    : [];
  const offers = note.offeredSkills || splitSkill[0] || "No offers listed";
  const wants = note.desiredSkills || splitSkill[1] || "No wants listed";
  const description = note.description || note.contact || "";
  const tagLine =
    Array.isArray(note.tags) && note.tags.length
      ? `Tags: ${note.tags.join(", ")}`
      : "";
  const noteId = note._id || note.id || "";
  row.innerHTML = `
    <div>
      <h4>${note.title || "Untitled"}</h4>
      <small>By: ${author}</small>
      <small>Offers: ${offers}</small>
      <small>Wants: ${wants}</small>
      <small>${description}</small>
      <small>${tagLine}</small>
    </div>
    <div class="admin-post-actions">
      <button class="danger-btn" type="button" data-admin-delete data-id="${noteId}">
        Delete
      </button>
    </div>
  `;
  adminPostsList.appendChild(row);
}

function renderAdminPosts(posts = []) {
  adminPostsCache = posts.slice();
  if (adminPostsCount) {
    adminPostsCount.textContent = posts.length.toString();
  }
  if (!adminPostsList || !adminPostsEmpty) return;
  adminPostsList.innerHTML = "";
  if (!posts.length) {
    adminPostsEmpty.style.display = "block";
    return;
  }
  adminPostsEmpty.style.display = "none";
  posts.forEach((note) => addAdminPostRow(note));
}

async function loadAdminPosts() {
  if (!isAdminSession) return;
  try {
    const posts = await fetchPosts(false);
    renderAdminPosts(posts);
    if (adminStatus && !posts.length) {
      setStatus(adminStatus, "No posts available.", "");
    }
  } catch (err) {
    console.error("Failed to load admin posts", err);
    setStatus(
      adminStatus,
      err.message || "Failed to load posts for admin.",
      "error",
    );
  }
}

async function deleteAdminPost(button, noteId) {
  if (!isAdminSession || !noteId) return;
  const confirmed = window.confirm("Delete this post?");
  if (!confirmed) return;
  button.disabled = true;
  setStatus(adminStatus, "Deleting post...", "");
  try {
    await requestJSON(`${NOTES_URL}/${encodeURIComponent(noteId)}`, {
      method: "DELETE",
    });
    adminPostsCache = adminPostsCache.filter(
      (post) => (post._id || post.id || "").toString() !== noteId,
    );
    renderAdminPosts(adminPostsCache);
    setStatus(adminStatus, "Post removed.", "success");
  } catch (err) {
    console.error("Admin delete failed", err);
    setStatus(adminStatus, err.message || "Failed to delete post.", "error");
  } finally {
    button.disabled = false;
  }
}

// Fetch the signed-in user's posts and sync the list UI.
async function loadAndRenderPosts() {
  try {
    const notes = await fetchPosts(true);
    renderPosts(notes);
    setStatus(createStatus, "", "");
  } catch (err) {
    console.error("Failed to load posts", err);
    setStatus(createStatus, err.message || "Failed to load posts.", "error");
  }
}

// Allow users to publish new notes directly from the dashboard.
function setupCreatePost() {
  const btn = q("#createPostBtn");
  if (!btn) return;
  btn.addEventListener("click", async () => {
    if (!loggedIn) {
      toggleOverlay(true);
      loginError.textContent = "Please log in first.";
      return;
    }
    if (isAdminSession) {
      setStatus(createStatus, "Admin users cannot create posts.", "error");
      return;
    }

    const post = {
      title: q("#postTitle")?.value.trim() || "",
      desiredSkills: q("#postDesired")?.value.trim() || "",
      offeredSkills: q("#postOffered")?.value.trim() || "",
      description: q("#postDescription")?.value.trim() || "",
      tags: parseTagsInput(q("#postTags")?.value || ""),
      difficulty: normalizeDifficulty(q("#postDifficulty")?.value || ""),
    };

    // Minimal frontend validation; backend will coerce further.
    if (
      !post.title ||
      !post.offeredSkills ||
      !post.desiredSkills ||
      !post.description
    ) {
      setStatus(
        createStatus,
        "Please fill title, offered, desired, and contact info.",
        "error",
      );
      return;
    }

    btn.disabled = true;
    setStatus(createStatus, "Publishing post...", "");
    try {
      const created = await createPost(post);
      addPostRow(created);
      toggleEmptyState(false);
      setStatus(createStatus, "Post created!", "success");
      [
        "#postTitle",
        "#postDesired",
        "#postOffered",
        "#postDescription",
        "#postTags",
      ].forEach((sel) => {
        const field = q(sel);
        if (field) field.value = "";
      });
      const diffSelect = q("#postDifficulty");
      if (diffSelect) diffSelect.value = "intermediate";
    } catch (err) {
      console.error("Create post failed", err);
      setStatus(createStatus, err.message || "Failed to create post.", "error");
    } finally {
      btn.disabled = false;
    }
  });
}

function setupLogin() {
  if (!loginBtn || !signupLink) return;

  loginBtn.addEventListener("click", async () => {
    const username = q("#loginUser")?.value;
    const password = q("#loginPass")?.value;
    loginError.textContent = "";
    loginBtn.disabled = true;
    const originalLabel = loginBtn.textContent;
    loginBtn.textContent =
      authMode === "signup" ? "Signing up..." : "Logging in...";
    try {
      const mode = authMode;
      const result =
        mode === "signup"
          ? await loginController.signup(username, password)
          : await loginController.login(username, password);
      if (!result.ok) {
        loginError.textContent =
          result.error ||
          loginController.getError() ||
          "Authentication failed.";
        return;
      }
      if (mode === "signup") {
        loginError.textContent = "Account created! You're now logged in.";
      } else {
        loginError.textContent = "";
      }
      await refreshSessionState(result.session);
      setAuthMode("login");
    } catch (err) {
      console.error("Auth failed", err);
      loginError.textContent = err.message || "Authentication failed.";
    } finally {
      loginBtn.disabled = false;
      loginBtn.textContent = originalLabel;
    }
  });

  const passwordInput = q("#loginPass");
  if (passwordInput) {
    passwordInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") loginBtn.click();
    });
  }

  signupLink.addEventListener("click", (e) => {
    e.preventDefault();
    const nextMode = authMode === "login" ? "signup" : "login";
    setAuthMode(nextMode);
    loginError.textContent = "";
  });
}

function setupLogoutButton() {
  if (!logoutBtn) return;
  logoutBtn.addEventListener("click", async () => {
    if (!loggedIn) {
      toggleOverlay(true);
      return;
    }
    const originalLabel = logoutBtn.textContent;
    logoutBtn.disabled = true;
    logoutBtn.textContent = "Logging out...";
    try {
      const result = await loginController.logout();
      if (!result.ok && loginError) {
        loginError.textContent =
          result.error || loginController.getError() || "Logout failed.";
      }
    } catch (err) {
      console.error("Logout failed", err);
    } finally {
      logoutBtn.textContent = originalLabel;
      logoutBtn.disabled = false;
      await refreshSessionState();
    }
  });
}

// See if the user already has a valid cookie; if so, hydrate immediately.
async function checkSession() {
  await refreshSessionState();
}

async function refreshSessionState(existingSession) {
  try {
    let session = existingSession || null;
    if (!session) {
      const result = await loginController.fetchSession();
      if (!result.ok) {
        throw new Error(
          result.error || loginController.getError() || "Session check failed.",
        );
      }
      session = result.session;
    }
    await applySession(session);
  } catch (err) {
    console.error("Session check failed", err);
    loggedIn = false;
    setAdminMode(false);
    toggleOverlay(true);
    setAuthMode("login");
  }
}

async function applySession(session) {
  currentUser = null;
  const usernameEl = q("#profileUsername");

  if (!session) {
    loggedIn = false;
    setAdminMode(false);
    toggleOverlay(true);
    setAuthMode("login");
    if (usernameEl) usernameEl.textContent = "@login required";
    setLogoutVisibility(false);
    return;
  }

  loggedIn = true;
  toggleOverlay(false);
  setLogoutVisibility(true);
  const adminMode = session.role === "admin";
  if (usernameEl) {
    if (adminMode) {
      usernameEl.textContent = "@admin (admin mode)";
    } else if (session.username) {
      usernameEl.textContent = `@${session.username}`;
    } else {
      usernameEl.textContent = "@loading";
    }
  }
  setAdminMode(adminMode);
  if (adminMode) {
    setStatus(adminStatus, "You can delete all posts below.", "");
    return;
  }
  await Promise.all([loadProfile(), loadAndRenderPosts()]);
}

function setAdminMode(enabled) {
  isAdminSession = !!enabled;
  if (adminPanel) {
    adminPanel.hidden = !enabled;
  }
  userPanels.forEach((panel) => {
    if (panel instanceof HTMLElement) {
      panel.hidden = !!enabled;
    }
  });
  if (!enabled && adminStatus) {
    setStatus(adminStatus, "", "");
    renderAdminPosts([]);
  } else if (enabled) {
    loadAdminPosts();
  }
}

function setupAdminControls() {
  if (purgePostsBtn) {
    purgePostsBtn.addEventListener("click", async () => {
      if (!isAdminSession) return;
      const confirmed = window.confirm(
        "This will delete every post on SkillSwap. Continue?",
      );
      if (!confirmed) return;
      setStatus(adminStatus, "Deleting all posts...", "");
      purgePostsBtn.disabled = true;
      try {
        const result = await requestJSON(ADMIN_NOTES_URL, { method: "DELETE" });
        const deleted = Number(result?.deleted) || 0;
        setStatus(
          adminStatus,
          `Deleted ${deleted} ${deleted === 1 ? "post" : "posts"}.`,
          "success",
        );
        adminPostsCache = [];
        renderAdminPosts([]);
      } catch (err) {
        console.error("Admin purge failed", err);
        setStatus(
          adminStatus,
          err.message || "Failed to delete posts.",
          "error",
        );
      } finally {
        purgePostsBtn.disabled = false;
      }
    });
  }

  if (adminPostsReloadBtn) {
    adminPostsReloadBtn.addEventListener("click", () => {
      loadAdminPosts();
    });
  }

  if (adminPostsList) {
    adminPostsList.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (!target.matches("[data-admin-delete]")) return;
      const noteId = target.dataset.id;
      if (!noteId) return;
      deleteAdminPost(target, noteId);
    });
  }
}

// Entry point once the DOM is ready.
function init() {
  setAuthMode("login");
  toggleOverlay(true);
  setupLogin();
  setupLogoutButton();
  setupProfileForm();
  setupCreatePost();
  setupAdminControls();
  setupAvatarPreview();
  autoResizeTextarea(q("#profileBio"));
  autoResizeTextarea(q("#postDescription"));
  setLogoutVisibility(false);
  checkSession();
}

function setupAvatarPreview() {
  if (!profileImageInput || !profileImagePreview) return;
  const update = () => {
    const raw = profileImageInput.value.trim();
    applyAvatarPreview(raw);
  };
  profileImageInput.addEventListener("input", update);
  update();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
