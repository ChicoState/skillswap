/* FILE HEADER
 * AUTHOR: Harsh Sharma | CREATED: 10/05/2025
 * UPDATED: 12/11/2025 | BY: Codex | COMMENTS: Hook posts UI to backend controller
 * FILE DESCRIPTION: handler.js — main page interactions for SkillSwap
 */

import PostController from "./controllers/PostController.js";

console.log("main page handler.js loaded");

const controller = new PostController();
const CARD_IDS = ["post1", "post2", "post3"];
const POLL_INTERVAL_MS = 5000;

let contactBox = null;
let currentlyDisabled = null;
let pollHandle = null;

function safeQuery(selector, parent = document) {
  return parent.querySelector(selector);
}

function updatePost(id, { title, author, skills, desc, contact } = {}) {
  const card = document.getElementById(id);
  if (!card) return false;

  if (title !== undefined) {
    const t = safeQuery(".post-title", card);
    if (t) t.textContent = title;
  }

  if (author !== undefined) {
    const a = safeQuery(".post-author", card);
    if (a) a.textContent = author;
  }

  if (skills !== undefined) {
    const s = safeQuery(".post-skills", card);
    if (s) s.textContent = skills;
  }

  if (desc !== undefined) {
    const d = safeQuery(".post-desc", card);
    if (d) d.textContent = desc;
  }

  if (contact !== undefined) {
    card.dataset.contact = contact;
  }

  return true;
}

function mapPostToCard(post) {
  return {
    title: post.title || "Untitled swap",
    author: post.author ? `By ${post.author}` : "By SkillSwap member",
    skills: post.skill || "Skill details unavailable",
    desc: post.description || "",
    contact: post.contact || "",
  };
}

function clearSelection() {
  if (currentlyDisabled) {
    currentlyDisabled.classList.remove("is-removed");
    currentlyDisabled.disabled = false;
    currentlyDisabled = null;
  }
  if (contactBox) contactBox.value = "";
}

function stopPolling() {
  if (pollHandle) {
    clearInterval(pollHandle);
    pollHandle = null;
  }
}

function ensureInventory(requiredCount) {
  if (controller.GetPosts().length >= requiredCount) {
    stopPolling();
    return;
  }
  if (pollHandle) return;
  pollHandle = setInterval(async () => {
    const before = controller.GetPosts().length;
    try {
      await controller.LoadPosts({ preserveIndex: true });
    } catch (err) {
      console.error("Polling refresh failed", err);
      return;
    }
    renderPosts();
    if (controller.GetPosts().length >= requiredCount) {
      stopPolling();
    } else if (controller.GetPosts().length <= before) {
      // keep polling; nothing new yet
    }
  }, POLL_INTERVAL_MS);
}

function renderPosts() {
  const posts = controller.GetCurrentPosts();
  CARD_IDS.forEach((id, idx) => {
    const card = document.getElementById(id);
    if (!card) return;

    const post = posts[idx];
    if (post) {
      card.style.visibility = "visible";
      card.classList.remove("is-removed");
      card.disabled = false;
      updatePost(id, mapPostToCard(post));
    } else {
      card.style.visibility = "hidden";
      card.dataset.contact = "";
    }
  });

  if (!posts.length && contactBox) {
    contactBox.placeholder = "No posts yet. Check back soon!";
  }
}

async function hydratePosts() {
  try {
    await controller.LoadPosts();
  } catch (err) {
    console.error("Failed to load posts", err);
  }
  clearSelection();
  renderPosts();
  ensureInventory(controller.pageSize);
}

function attachCardEvents() {
  document.querySelectorAll(".post-card").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!btn.dataset.contact) {
        btn.dataset.contact = "";
      }

      if (currentlyDisabled && currentlyDisabled !== btn) {
        currentlyDisabled.classList.remove("is-removed");
        currentlyDisabled.disabled = false;
      }
      btn.classList.add("is-removed");
      btn.disabled = true;
      currentlyDisabled = btn;

      if (contactBox) contactBox.value = btn.dataset.contact || "";
    });
  });
}

function setupNav(prevBtn, nextBtn) {
  if (prevBtn) {
    prevBtn.addEventListener("click", async () => {
      if (!controller.HasPosts()) return;
      try {
        await controller.LoadPosts({ preserveIndex: true });
      } catch (err) {
        console.error("Refresh before previous failed", err);
      }
      controller.GetPreviousPosts();
      clearSelection();
      renderPosts();
      ensureInventory(controller.postIndex + controller.pageSize);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", async () => {
      const hadPosts = controller.HasPosts();
      try {
        await controller.LoadPosts({
          preserveIndex: hadPosts,
        });
      } catch (err) {
        console.error("Refresh before next failed", err);
      }
      if (!controller.HasPosts()) {
        renderPosts();
        ensureInventory(controller.pageSize);
        return;
      }
      if (hadPosts) {
        controller.GetNextPosts();
      }
      clearSelection();
      renderPosts();
      ensureInventory(controller.postIndex + controller.pageSize);
    });
  }
}

function setupSearch() {
  const search = document.getElementById("search");
  if (!search) return;
  let debounceTimer = null;

  async function runSearch() {
    const term = search.value.trim();
    stopPolling();
    try {
      await controller.LoadPosts({ query: term });
    } catch (err) {
      console.error("Search request failed", err);
    }
    clearSelection();
    renderPosts();
    ensureInventory(controller.pageSize);
  }

  search.addEventListener("input", () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(runSearch, 250);
  });
}

async function setupHandlers() {
  contactBox = document.getElementById("contactBox");
  const prevBtn = document.getElementById("prev");
  const nextBtn = document.getElementById("next");

  setupNav(prevBtn, nextBtn);
  attachCardEvents();
  setupSearch();

  await hydratePosts();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", setupHandlers);
} else {
  setupHandlers();
}
