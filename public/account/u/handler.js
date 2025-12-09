/* FILE HEADER
 * AUTHOR: Harsh Sharma | CREATED: 11/11/2025
 * UPDATED: 11/19/2025 | BY: Harsh Sharma | COMMENTS: File comment normalization.
 * FILE DESCRIPTION: Read-only profile page handler script that fetches and renders user data.
 */
import LoginController from "/script/controllers/LoginController.js";

const DEFAULT_AVATAR = "/account/default.svg";
const loginController = new LoginController();

function q(sel, root = document) {
  return root.querySelector(sel);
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

const reviewsListEl = q(".reviews-list");
const reviewFormSection = q("#reviewFormSection");
const reviewStars = q("#reviewStars");
const reviewText = q("#reviewText");
const reviewStatus = q("#reviewStatus");
const reviewSubmitBtn = q("#reviewSubmitBtn");
const reviewLoginNote = q("#reviewLoginNote");
const profilePhoto = q("#profilePhoto");
const profilePhotoWrap = q("#profilePhotoWrap");

let viewer = null;
let targetUsername = null;
let viewerHasReview = false;
let recentIndex = 0;
let recentPosts = [];
let backLink = "/";

function getUsernameFromPath() {
  const parts = window.location.pathname.split("/").filter(Boolean);
  return parts[2] ? decodeURIComponent(parts[2]) : null;
}

async function loadProfile() {
  const main = q(".profile-main");

  if (!targetUsername) {
    if (main) main.textContent = "No username provided in URL.";
    return;
  }

  try {
    const res = await fetch(`/api/users/${encodeURIComponent(targetUsername)}`);
    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || "Failed to load profile.");
    }
    const data = await res.json();
    renderProfile(data);
  } catch (err) {
    console.error(err);
    if (main) main.textContent = err.message || "Failed to load profile.";
  }
}

// Update the page
function renderProfile(user) {
  // name
  const nameEl = q(".profile-name");
  if (nameEl) nameEl.textContent = user.displayName || user.username;

  setProfilePhoto(user.profileImage);

  viewerHasReview = false;

  // bio
  const bioEl = q(".profile-bio");
  if (bioEl) bioEl.textContent = user.bio || "";

  // skills
  const skillsList = q(".skills-list");
  if (skillsList) {
    skillsList.innerHTML = "";
    const skills = user.skills || [];
    if (skills.length === 0) {
      const li = document.createElement("li");
      li.textContent = "No skills listed yet.";
      skillsList.appendChild(li);
    } else {
      skills.forEach((s) => {
        const li = document.createElement("li");
        li.textContent = s;
        skillsList.appendChild(li);
      });
    }
  }

  renderRecentPosts(user);

  // reviews
  if (reviewsListEl) {
    reviewsListEl.innerHTML = "";
    const reviews = user.reviews || [];
    if (viewer) {
      viewerHasReview = reviews.some(
        (r) => r.author && r.author === viewer.username,
      );
    }
    if (reviews.length === 0) {
      const p = document.createElement("p");
      p.textContent = "No reviews yet.";
      reviewsListEl.appendChild(p);
      return;
    }

    reviews.forEach((r) => {
      const isViewerReview =
        viewer && viewer.username && r.author && r.author === viewer.username;
      const card = document.createElement("article");
      card.className = "review-card";

      const header = document.createElement("div");
      header.className = "review-header";

      const h2 = document.createElement("h2");
      h2.textContent = "Review";

      const stars = document.createElement("span");
      stars.className = "review-stars";
      const count = typeof r.stars === "number" && r.stars > 0 ? r.stars : 5;
      stars.textContent = "★★★★★".slice(0, Math.max(1, Math.min(5, count)));

      header.appendChild(h2);
      header.appendChild(stars);

      const body = document.createElement("p");
      body.textContent = r.text || "";

      const meta = document.createElement("div");
      meta.className = "review-meta";

      const authorLabel = r.authorDisplayName || r.author || "SkillSwap member";
      if (r.author) {
        const authorBtn = document.createElement("button");
        authorBtn.type = "button";
        authorBtn.className = "review-author-link";
        authorBtn.textContent = authorLabel;
        authorBtn.addEventListener("click", () => {
          window.location.href = `/account/u/${encodeURIComponent(r.author)}`;
        });
        meta.appendChild(authorBtn);
      } else {
        const authorSpan = document.createElement("span");
        authorSpan.textContent = authorLabel;
        meta.appendChild(authorSpan);
      }

      if (isViewerReview) {
        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.className = "review-remove-btn";
        removeBtn.textContent = "Remove review";
        removeBtn.addEventListener("click", async () => {
          await rescindReview(removeBtn);
        });
        meta.appendChild(removeBtn);
      }

      card.appendChild(header);
      card.appendChild(meta);
      card.appendChild(body);
      reviewsListEl.appendChild(card);
    });
  }

  updateReviewFormVisibility();
}

function renderRecentPosts(user) {
  const track = q("#recentTrack");
  const empty = q("#recentEmpty");
  const prevBtn = q("#recentPrev");
  const nextBtn = q("#recentNext");
  if (!track || !empty || !prevBtn || !nextBtn) return;

  const rp = [];
  if (Array.isArray(user.recentPosts)) {
    rp.push(...user.recentPosts);
  } else if (user.recentPost) {
    rp.push(user.recentPost);
  }
  recentPosts = rp
    .map((p) => ({
      id: p._id || p.id || "",
      title: p.title || "Untitled post",
    }))
    .filter((p) => !!p.title);

  track.innerHTML = "";
  if (!recentPosts.length) {
    empty.style.display = "block";
    prevBtn.disabled = true;
    nextBtn.disabled = true;
    return;
  }

  empty.style.display = "none";
  recentIndex = 0;
  const windowSize = 3;

  const buildCard = (post, idx) => {
    const card = document.createElement("div");
    card.className = "recent-card";
    card.dataset.index = String(idx);
    card.textContent = post.title;
    card.addEventListener("click", () => {
      const params = new URLSearchParams();
      if (post.title) params.set("title", post.title);
      params.set("from", window.location.pathname);
      window.location.href = `/?${params.toString()}`;
    });
    return card;
  };

  const render = () => {
    track.innerHTML = "";
    const slice = recentPosts.slice(recentIndex, recentIndex + windowSize);
    slice.forEach((post, i) => {
      track.appendChild(buildCard(post, recentIndex + i));
    });
    prevBtn.disabled = recentIndex <= 0;
    nextBtn.disabled = recentIndex + windowSize >= recentPosts.length;
  };

  prevBtn.onclick = () => {
    if (recentIndex > 0) {
      recentIndex = Math.max(0, recentIndex - 1);
      render();
    }
  };

  nextBtn.onclick = () => {
    if (recentIndex + windowSize < recentPosts.length) {
      recentIndex = Math.min(recentPosts.length - windowSize, recentIndex + 1);
      render();
    }
  };

  render();
}

function setProfilePhoto(url) {
  const clean = (url || "").trim();
  const hasCustom = clean && clean !== DEFAULT_AVATAR;
  if (profilePhoto) {
    profilePhoto.src = hasCustom ? clean : DEFAULT_AVATAR;
    profilePhoto.style.display = hasCustom ? "block" : "none";
  }
  if (profilePhotoWrap) {
    profilePhotoWrap.classList.toggle("has-image", !!hasCustom);
  }
}

async function loadViewer() {
  const result = await loginController.fetchSession();
  if (!result.ok) {
    console.error(
      "Failed to determine viewer",
      new Error(
        result.error || loginController.getError() || "Viewer lookup failed.",
      ),
    );
    viewer = null;
  } else {
    viewer = result.session;
  }
  updateReviewFormVisibility();
}

function updateReviewFormVisibility() {
  if (!reviewFormSection) return;
  const canReview =
    viewer &&
    viewer.username &&
    targetUsername &&
    viewer.username !== targetUsername;
  const allowed = canReview && !viewerHasReview;
  if (reviewSubmitBtn) reviewSubmitBtn.disabled = !allowed;
  if (reviewText) reviewText.disabled = !allowed;
  if (reviewStars) reviewStars.disabled = !allowed;
  if (reviewLoginNote) {
    if (!viewer) {
      reviewLoginNote.textContent = "Log in to leave a review.";
    } else if (viewer.username === targetUsername) {
      reviewLoginNote.textContent = "You can't review yourself.";
    } else if (viewerHasReview) {
      reviewLoginNote.textContent =
        "You've already left a review. Remove it below if needed.";
    } else {
      reviewLoginNote.textContent = "";
    }
  }
}

function setupReviewForm() {
  if (!reviewSubmitBtn) return;
  autoResizeTextarea(reviewText);
  reviewSubmitBtn.addEventListener("click", async () => {
    if (!viewer || viewer.username === targetUsername) return;
    const message = reviewText?.value.trim() || "";
    if (!message) {
      setReviewStatus("Please enter your feedback before submitting.", "error");
      return;
    }
    const stars = Number(reviewStars?.value) || 5;
    reviewSubmitBtn.disabled = true;
    setReviewStatus("Submitting review...", "");
    try {
      const res = await fetch(
        `/api/users/${encodeURIComponent(targetUsername)}/reviews`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ text: message, stars }),
        },
      );
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || "Failed to submit review.");
      }
      if (reviewText) reviewText.value = "";
      if (reviewStars) reviewStars.value = "5";
      setReviewStatus("Thanks for the review!", "success");
      await loadProfile();
      viewerHasReview = true;
      updateReviewFormVisibility();
    } catch (err) {
      console.error("Review submission failed", err);
      setReviewStatus(err.message || "Failed to submit review.", "error");
    } finally {
      reviewSubmitBtn.disabled = false;
    }
  });
}

function setReviewStatus(message, state = "") {
  if (!reviewStatus) return;
  reviewStatus.textContent = message;
  if (state) reviewStatus.dataset.state = state;
  else delete reviewStatus.dataset.state;
}

async function rescindReview(triggerBtn) {
  if (!viewer || viewer.username === targetUsername) return;
  setReviewStatus("Removing review...", "");
  if (triggerBtn) triggerBtn.disabled = true;
  try {
    const res = await fetch(
      `/api/users/${encodeURIComponent(targetUsername)}/reviews`,
      {
        method: "DELETE",
        credentials: "include",
      },
    );
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(txt || "Failed to remove review.");
    }
    setReviewStatus("Review removed.", "success");
    viewerHasReview = false;
    await loadProfile();
    updateReviewFormVisibility();
  } catch (err) {
    console.error("Failed to remove review", err);
    setReviewStatus(err.message || "Failed to remove review.", "error");
  } finally {
    if (triggerBtn) triggerBtn.disabled = false;
  }
}

function setupBackLink() {
  const btn = q("#backToPostsBtn");
  if (!btn) return;
  const urlParams = new URLSearchParams(window.location.search);
  const from = urlParams.get("from");
  const ref = document.referrer;
  if (from) {
    backLink = from;
  } else if (ref && ref.startsWith(window.location.origin)) {
    backLink = ref;
  } else {
    backLink = "/";
  }
  btn.addEventListener("click", () => {
    if (backLink) {
      window.location.href = backLink;
    } else {
      window.history.back();
    }
  });
}

async function init() {
  targetUsername = getUsernameFromPath();
  if (!targetUsername) {
    const main = q(".profile-main");
    if (main) main.textContent = "No username provided in URL.";
    return;
  }
  setupBackLink();
  setupReviewForm();
  await loadViewer();
  await loadProfile();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
