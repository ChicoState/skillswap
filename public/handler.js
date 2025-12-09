/* FILE HEADER
 * AUTHOR: Harsh Sharma | CREATED: 10/05/2025
 * UPDATED: 11/11/2025 | BY: Harsh Sharma | COMMENTS: Landing page hooked to live posts feed.
 * UPDATED: 11/19/2025 | BY: Harsh Sharma | COMMENTS: File comment normalization.
 * UPDATED: 02/20/2026 | BY: Harsh Sharma | COMMENTS: Slim handler that only wires events to the landing controller.
 * FILE DESCRIPTION: Main landing page handler that registers events for SkillSwap posts UI.
 */

import LandingPageController from "./controller.js";

console.log("main page handler.js loaded");

const controller = new LandingPageController();

function setupNav(prevBtn, nextBtn) {
  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      controller.goPrevious();
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      controller.goNext();
    });
  }
}

// Debounced search bar that filters posts via the backend query param.
function setupSearch() {
  const search = document.getElementById("search");
  if (!search) return;
  let debounceTimer = null;

  const runSearch = () => {
    controller.search(search.value);
  };

  search.addEventListener("input", () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(runSearch, 250);
  });
}

function applyInitialSearch() {
  const params = new URLSearchParams(window.location.search);
  const title = params.get("title");
  const qParam = params.get("q");
  const searchInput = document.getElementById("search");
  if (title) {
    if (searchInput) searchInput.value = title;
    controller.search(title, { titleOnly: true });
  } else if (qParam) {
    if (searchInput) searchInput.value = qParam;
    controller.search(qParam);
  }
}

function setupTagFilters() {
  const input = document.getElementById("tagFilterInput");
  const addBtn = document.getElementById("addTagBtn");
  const clearBtn = document.getElementById("clearTagsBtn");
  const activeList = document.getElementById("activeTagList");
  const levelButtonsWrap = document.getElementById("levelFilterButtons");
  const levelButtons = levelButtonsWrap
    ? Array.from(levelButtonsWrap.querySelectorAll(".level-filter-btn"))
    : [];

  const normalizeLevel = (value) => {
    const raw = (value || "").toString().trim().toLowerCase();
    if (["beginner", "intermediate", "hard"].includes(raw)) return raw;
    if (["easy"].includes(raw)) return "beginner";
    if (["adv", "advanced", "expert", "pro"].includes(raw)) return "hard";
    return "";
  };

  const renderActiveTags = () => {
    if (!activeList) return;
    activeList.innerHTML = "";
    const tags = controller.getActiveTags();
    const level = normalizeLevel(
      controller.getActiveDifficulty ? controller.getActiveDifficulty() : "",
    );
    if (!tags.length && !level) {
      const placeholder = document.createElement("span");
      placeholder.className = "tag-chip tag-chip--ghost";
      placeholder.textContent = "No tags selected";
      activeList.appendChild(placeholder);
      return;
    }
    if (level) {
      const levelChip = document.createElement("span");
      levelChip.className = "tag-chip tag-chip--level";
      levelChip.textContent =
        level === "beginner"
          ? "Beginner"
          : level === "hard"
            ? "Hard"
            : "Intermediate";
      const remove = document.createElement("button");
      remove.type = "button";
      remove.dataset.levelRemove = "true";
      remove.setAttribute("aria-label", "Clear level filter");
      remove.textContent = "x";
      levelChip.appendChild(remove);
      activeList.appendChild(levelChip);
    }
    tags.forEach((tag) => {
      const chip = document.createElement("span");
      chip.className = "tag-chip";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.tagRemove = tag;
      btn.setAttribute("aria-label", `Remove tag ${tag}`);
      btn.textContent = "x";
      chip.append(document.createTextNode(tag), btn);
      activeList.appendChild(chip);
    });
  };

  const addTagFromInput = async () => {
    const value = (input?.value || "").trim();
    if (!value) return;
    const added = await controller.addFilterTag(value);
    if (added && input) {
      input.value = "";
    }
    renderActiveTags();
  };

  const syncLevelButtons = () => {
    const activeLevel = normalizeLevel(
      controller.getActiveDifficulty ? controller.getActiveDifficulty() : "",
    );
    levelButtons.forEach((btn) => {
      const level = normalizeLevel(btn.dataset.level);
      const isActive = level && activeLevel === level;
      btn.setAttribute("aria-pressed", isActive ? "true" : "false");
    });
  };

  addBtn?.addEventListener("click", () => {
    addTagFromInput();
  });

  input?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addTagFromInput();
    }
  });

  activeList?.addEventListener("click", async (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const tag = target.dataset.tagRemove;
    const clearLevel = target.dataset.levelRemove;
    if (tag) {
      await controller.removeFilterTag(tag);
      renderActiveTags();
    } else if (clearLevel) {
      await controller.clearDifficultyFilter();
      syncLevelButtons();
      renderActiveTags();
    }
  });

  clearBtn?.addEventListener("click", async () => {
    controller.clearFilterTags();
    await controller.clearDifficultyFilter();
    syncLevelButtons();
    renderActiveTags();
  });

  levelButtonsWrap?.addEventListener("click", async (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const level = normalizeLevel(target.dataset.level);
    if (!level) return;
    const current = normalizeLevel(
      controller.getActiveDifficulty ? controller.getActiveDifficulty() : "",
    );
    const nextLevel = current === level ? "" : level;
    if (nextLevel) await controller.setDifficultyFilter(nextLevel);
    else await controller.clearDifficultyFilter();
    syncLevelButtons();
    renderActiveTags();
  });

  syncLevelButtons();
  renderActiveTags();
}

function setupKeyboardNav() {
  window.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const target = event.target;
    const isTyping =
      target instanceof HTMLElement &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable);
    if (isTyping) return;
    event.preventDefault();
    if (event.key === "ArrowRight") controller.goNext();
    else controller.goPrevious();
  });
}

function setupDragNav(scroller) {
  if (!scroller) return;
  let startX = null;
  let pointerId = null;

  const reset = () => {
    startX = null;
    pointerId = null;
  };

  scroller.addEventListener("pointerdown", (event) => {
    startX = event.clientX;
    pointerId = event.pointerId;
  });

  scroller.addEventListener("pointerup", (event) => {
    if (pointerId !== event.pointerId || startX === null) {
      reset();
      return;
    }
    const deltaX = event.clientX - startX;
    const threshold = 60;
    if (deltaX <= -threshold) {
      controller.goNext();
    } else if (deltaX >= threshold) {
      controller.goPrevious();
    }
    reset();
  });

  scroller.addEventListener("pointercancel", reset);
}

function setupInfiniteScroll(scroller) {
  if (!scroller) return;
  scroller.addEventListener("scroll", () => {
    controller.maybeAppendMore(scroller);
  });
}

function setupTagToggle() {
  const toggleBtn = document.getElementById("tagFilterToggle");
  const tagSection = document.getElementById("tagFilter");
  if (!toggleBtn || !tagSection) return;

  const setVisibility = (isVisible) => {
    tagSection.classList.toggle("is-hidden", !isVisible);
    toggleBtn.setAttribute("aria-expanded", isVisible ? "true" : "false");
  };

  setVisibility(false);

  toggleBtn.addEventListener("click", () => {
    const currentlyHidden = tagSection.classList.contains("is-hidden");
    setVisibility(currentlyHidden);
  });
}

// Entry point that wires listeners + hydrates once the DOM is ready.
async function setupHandlers() {
  const prevBtn = document.getElementById("prev");
  const nextBtn = document.getElementById("next");
  const scroller = document.querySelector(".posts-scroll");

  controller.setScroller(scroller);

  setupNav(prevBtn, nextBtn);
  setupSearch();
  setupTagFilters();
  setupKeyboardNav();
  setupDragNav(scroller);
  setupInfiniteScroll(scroller);
  setupTagToggle();

  await controller.init();
  applyInitialSearch();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", setupHandlers);
} else {
  setupHandlers();
}
