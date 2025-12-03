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

function attachCardEvents() {
  document.querySelectorAll(".post-card").forEach((btn) => {
    btn.addEventListener("click", () => {
      controller.handleCardSelect(btn);
    });

    btn.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        btn.click();
      }
    });
  });
}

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

function attachAuthorLinkEvents() {
  document.querySelectorAll(".post-author-link").forEach((btn) => {
    btn.addEventListener("click", (event) => {
      event.stopPropagation();
      controller.navigateToProfile(btn.dataset.username);
    });
  });
}

// Entry point that wires listeners + hydrates once the DOM is ready.
async function setupHandlers() {
  const prevBtn = document.getElementById("prev");
  const nextBtn = document.getElementById("next");

  setupNav(prevBtn, nextBtn);
  attachCardEvents();
  attachAuthorLinkEvents();
  setupSearch();

  await controller.init();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", setupHandlers);
} else {
  setupHandlers();
}
