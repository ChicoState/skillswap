console.log("public index handler loaded");

const postsContainer = document.getElementById("posts");
const contactBox     = document.getElementById("contactBox");
const prevBtn        = document.getElementById("prev");
const nextBtn        = document.getElementById("next");
const searchInput    = document.getElementById("search");

let allPosts = [];
let visiblePosts = [];
let currentSelectedIndex = -1;

// notes from backend 
async function fetchNotes() {
  try {
    const res = await fetch("/notes");
    if (!res.ok) {
      console.error("Failed to load posts:", res.status);
      return [];
    }
    const notes = await res.json();

    // map note schema to post object
    return notes.map(n => ({
      id: n._id,
      title: n.title || "Untitled post",
      author: n.author || "Unknown",
      skill: n.skill || "",
      description: n.description || "",
      contact: n.contact || ""
    }));
  } catch (err) {
    console.error("Error loading posts", err);
    return [];
  }
}

// render helpers

function createPostCard(post, index) {
  const btn = document.createElement("button");
  btn.className = "post-card";
  btn.type = "button";
  btn.dataset.index = index;
  btn.dataset.contact = post.contact || "";

  btn.innerHTML = `
    <div class="post-title">${escapeHtml(post.title)}</div>
    <p class="post-author">${escapeHtml("By " + post.author)}</p>
    <p class="post-skills">${escapeHtml(post.skill)}</p>
    <p class="post-desc">${escapeHtml(post.description)}</p>
  `;

  btn.addEventListener("click", () => selectPost(index));

  return btn;
}

function renderPosts(list) {
  postsContainer.innerHTML = "";

  if (!list.length) {
    const empty = document.createElement("div");
    empty.textContent = "No posts yet. Be the first to share a skill on the Manage Posts page.";
    empty.style.gridColumn = "1 / -1";
    postsContainer.appendChild(empty);
    contactBox.value = "";
    currentSelectedIndex = -1;
    return;
  }

  list.forEach((post, i) => {
    const card = createPostCard(post, i);
    postsContainer.appendChild(card);
  });

  // auto-select first post
  selectPost(0);
}

// contact box

function selectPost(index) {
  if (index < 0 || index >= visiblePosts.length) return;

  currentSelectedIndex = index;

  // visual state
  document.querySelectorAll(".post-card").forEach((el, i) => {
    if (i === index) {
      el.classList.add("is-removed");
      el.disabled = true;
    } else {
      el.classList.remove("is-removed");
      el.disabled = false;
    }
  });

  const post = visiblePosts[index];
  contactBox.value = post.contact
    ? `Contact: ${post.contact}`
    : "No contact info provided.";
}

// Prev / Next navigation 

function selectNext(delta) {
  if (!visiblePosts.length) return;
  if (currentSelectedIndex === -1) {
    selectPost(0);
    return;
  }
  let idx = (currentSelectedIndex + delta + visiblePosts.length) % visiblePosts.length;
  selectPost(idx);
}

// Search filter 

function applySearch() {
  const q = (searchInput.value || "").trim().toLowerCase();
  if (!q) {
    visiblePosts = [...allPosts];
  } else {
    visiblePosts = allPosts.filter(p => {
      const text = `${p.title} ${p.author} ${p.skill} ${p.description}`.toLowerCase();
      return text.includes(q);
    });
  }
  renderPosts(visiblePosts);
}

// Utility 

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Init 

async function init() {
  allPosts = await fetchNotes();
  visiblePosts = [...allPosts];
  renderPosts(visiblePosts);

  prevBtn.addEventListener("click", () => selectNext(-1));
  nextBtn.addEventListener("click", () => selectNext(1));

  searchInput.addEventListener("input", () => applySearch());
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
